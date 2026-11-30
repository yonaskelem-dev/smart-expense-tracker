from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.settlement_repository import (
    create_settlement,
    get_group_settlements,
    get_user_settlements
)
from app.repositories.group_repository import is_group_member, get_group_by_id
from app.repositories.user_repository import get_user_by_id
from app.services.balance_service import calculate_group_balances
from app.services.email_service import send_settlement_notification_email

def record_settlement(
    db: Session,
    group_id: int,
    paid_to: int,
    amount: Decimal,
    current_user_id: int
):
    if not is_group_member(db, group_id, current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a group member"
        )

    if not is_group_member(db, group_id, paid_to):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The recipient is not a group member"
        )

    if paid_to == current_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot pay yourself"
        )

    balances = calculate_group_balances(db, group_id, current_user_id)

    payer_balance = next(
        (b["net_balance"] for b in balances if b["user_id"] == current_user_id),
        Decimal("0")
    )

    recipient_balance = next(
        (b["net_balance"] for b in balances if b["user_id"] == paid_to),
        Decimal("0")
    )

    if payer_balance >= 0 or recipient_balance <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This repayment is not supported by the current balances"
        )

    if amount > min(abs(payer_balance), recipient_balance):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Repayment exceeds the outstanding amount"
        )

    settlement = create_settlement(
        db,
        group_id,
        current_user_id,
        paid_to,
        amount
    )

    # Send repayment notification to the recipient
    payer = get_user_by_id(db, current_user_id)
    recipient = get_user_by_id(db, paid_to)
    group = get_group_by_id(db, group_id)

    if recipient and payer and group:
        send_settlement_notification_email(
            recipient_email=recipient.email,
            recipient_name=recipient.name,
            payer_name=payer.name,
            amount=amount,
            group_name=group.name
        )

    return settlement

def get_user_settlement_history(db: Session, current_user_id: int):
    settlements = get_user_settlements(db, current_user_id)
    results = []
    for s in settlements:
        grp = get_group_by_id(db, s.group_id)
        payer = get_user_by_id(db, s.paid_by)
        recipient = get_user_by_id(db, s.paid_to)
        results.append({
            "id": s.id,
            "group_id": s.group_id,
            "group_name": grp.name if grp else "Unknown Group",
            "paid_by": s.paid_by,
            "paid_by_name": payer.name if payer else "Unknown",
            "paid_to": s.paid_to,
            "paid_to_name": recipient.name if recipient else "Unknown",
            "amount": s.amount,
            "created_at": s.created_at
        })
    # Return newest first
    results.sort(key=lambda x: x["created_at"], reverse=True)
    return results

def get_settlement_suggestions(
    db: Session,
    group_id: int,
    current_user_id: int
):
    balances = calculate_group_balances(db, group_id, current_user_id)

    debtors = [
        {"user_id": b["user_id"], "name": b["name"], "amount": -b["net_balance"]}
        for b in balances if b["net_balance"] < 0
    ]

    creditors = [
        {"user_id": b["user_id"], "name": b["name"], "amount": b["net_balance"]}
        for b in balances if b["net_balance"] > 0
    ]

    suggestions = []
    i = 0
    j = 0

    while i < len(debtors) and j < len(creditors):
        amount = min(debtors[i]["amount"], creditors[j]["amount"])

        suggestions.append({
            "from_user_id": debtors[i]["user_id"],
            "from_user_name": debtors[i]["name"],
            "to_user_id": creditors[j]["user_id"],
            "to_user_name": creditors[j]["name"],
            "amount": amount
        })

        debtors[i]["amount"] -= amount
        creditors[j]["amount"] -= amount

        if debtors[i]["amount"] == 0:
            i += 1

        if creditors[j]["amount"] == 0:
            j += 1

    return suggestions
