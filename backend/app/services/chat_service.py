from decimal import Decimal
import json
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from sqlalchemy.orm import Session

from app.models.user import User
from app.repositories.expense_repository import get_group_expenses
from app.repositories.group_repository import get_user_groups
from app.services.balance_service import calculate_group_balances
from app.core.config import GEMINI_API_KEY, GEMINI_MODEL


def build_financial_context(db: Session, current_user: User) -> str:
    groups = get_user_groups(db, current_user.id)
    context = {
        "user": {"id": current_user.id, "name": current_user.name},
        "groups": [],
        "overall": {"owed": "0.00", "owes": "0.00"},
    }
    total_owed = Decimal("0")
    total_owe = Decimal("0")

    for group in groups:
        balances = calculate_group_balances(db, group.id, current_user.id)
        expenses = get_group_expenses(db, group.id)
        for balance in balances:
            if balance["user_id"] == current_user.id:
                net = balance["net_balance"]
                if net > 0:
                    total_owed += net
                elif net < 0:
                    total_owe += abs(net)

        context["groups"].append({
            "id": group.id,
            "name": group.name,
            "balances": [
                {
                    "user_id": balance["user_id"],
                    "name": balance["name"],
                    "net_balance": f"{balance['net_balance']:.2f}",
                }
                for balance in balances
            ],
            "recent_expenses": [
                {
                    "description": expense.description,
                    "amount": f"{expense.amount:.2f}",
                    "category": expense.category,
                    "date": expense.expense_date.isoformat(),
                }
                for expense in sorted(
                    expenses,
                    key=lambda item: item.expense_date,
                    reverse=True,
                )[:5]
            ],
        })

    context["overall"] = {
        "owed": f"{total_owed:.2f}",
        "owes": f"{total_owe:.2f}",
    }
    return json.dumps(context)


def generate_gemini_reply(
    db: Session,
    current_user: User,
    message: str,
) -> str | None:
    if not GEMINI_API_KEY:
        return None

    system_prompt = (
        "You are the expense assistant for this application. "
        "Answer clearly and concisely using only the authenticated user's "
        "financial context below. Do not invent users, groups, expenses, or "
        "balances. If the context does not contain an answer, say that. "
        "Never ask for or repeat API keys or passwords."
    )
    payload = {
        "system_instruction": {
            "parts": [{"text": system_prompt}],
        },
        "contents": [{
            "role": "user",
            "parts": [{
                "text": (
                    f"Financial context:\n{build_financial_context(db, current_user)}"
                    f"\n\nUser question:\n{message}"
                ),
            }],
        }],
        "generationConfig": {
            "temperature": 0.2,
            "maxOutputTokens": 300,
        },
    }
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{quote(GEMINI_MODEL, safe='')}:generateContent"
    )
    request = Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": GEMINI_API_KEY,
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=20) as response:
            result = json.loads(response.read().decode("utf-8"))
        candidates = result.get("candidates") or []
        if not candidates:
            return None
        parts = candidates[0].get("content", {}).get("parts") or []
        text = "".join(part.get("text", "") for part in parts).strip()
        return text or None
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError):
        return None


def respond_to_message(db: Session, current_user: User, message: str) -> str:
    ai_reply = generate_gemini_reply(db, current_user, message)
    if ai_reply:
        return ai_reply

    text = message.lower().strip()
    groups = get_user_groups(db, current_user.id)

    if not groups:
        if any(word in text for word in ("balance", "owe", "owed", "expense", "spending")):
            return "You are not in any expense groups yet. Create or join a group to start tracking."
        if any(word in text for word in ("hello", "hi", "hey")):
            return "Hi! I can help with your balances, groups, and recent expenses."

    if any(word in text for word in ("hello", "hi", "hey")):
        return "Hi! Ask me about 'my balance', 'my groups', or 'recent expenses'."

    if any(word in text for word in ("group", "groups")):
        names = ", ".join(group.name for group in groups)
        return f"You belong to {len(groups)} group(s): {names}." if names else "You are not in any expense groups yet."

    if any(word in text for word in ("recent", "latest", "expenses", "spending")):
        recent_expenses = []
        for group in groups:
            for expense in get_group_expenses(db, group.id):
                recent_expenses.append((expense.expense_date, expense.description, expense.amount, group.name))

        recent_expenses.sort(key=lambda item: item[0], reverse=True)
        if not recent_expenses:
            return "There are no expenses in your groups yet."

        lines = [
            f"{description} - ${amount:.2f} ({group_name})"
            for _, description, amount, group_name in recent_expenses[:5]
        ]
        return "Recent expenses:\n" + "\n".join(lines)

    if any(word in text for word in ("balance", "owe", "owed", "summary")):
        total_owed = Decimal("0")
        total_owe = Decimal("0")

        for group in groups:
            balances = calculate_group_balances(db, group.id, current_user.id)
            for balance in balances:
                if balance["user_id"] == current_user.id:
                    net = balance["net_balance"]
                    if net > 0:
                        total_owed += net
                    elif net < 0:
                        total_owe += abs(net)

        if total_owed == 0 and total_owe == 0:
            return "Your overall balance is settled."
        if total_owed > 0 and total_owe > 0:
            return f"You are owed ${total_owed:.2f} and you owe ${total_owe:.2f} overall."
        if total_owed > 0:
            return f"You are owed ${total_owed:.2f} overall."
        return f"You owe ${total_owe:.2f} overall."

    if any(word in text for word in ("help", "what can", "commands")):
        return "Try asking: 'What is my balance?', 'Show my groups', or 'Show recent expenses'."

    return "I can help with balances, groups, and recent expenses. Try: 'What is my balance?'"
