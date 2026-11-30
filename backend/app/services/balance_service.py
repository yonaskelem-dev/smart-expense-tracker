
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.balance_repository import (
    get_group_expense_splits,
    get_group_settlements
)
from app.repositories.expense_repository import get_group_expenses
from app.repositories.group_repository import (
    is_group_member,
    get_group_members
)
from app.repositories.user_repository import get_user_by_id


def calculate_group_balances(
    db: Session,
    group_id: int,
    current_user_id: int
):
    if not is_group_member(db, group_id, current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a group member"
        )

    members = get_group_members(db, group_id)
    splits = get_group_expense_splits(db, group_id)
    expenses = get_group_expenses(db, group_id)
    settlements = get_group_settlements(db, group_id)

    participant_ids = dict.fromkeys(
        [
            *(member.user_id for member in members),
            *(split.user_id for split in splits),
            *(expense.paid_by for expense in expenses),
            *(user_id for settlement in settlements for user_id in (settlement.paid_by, settlement.paid_to)),
        ]
    )
    balances = {
        user_id: Decimal("0.00")
        for user_id in participant_ids
    }

    for split in splits:
        balances[split.user_id] -= split.amount

    for expense in expenses:
        balances[expense.paid_by] += expense.amount

    for settlement in settlements:
        balances[settlement.paid_by] += settlement.amount
        balances[settlement.paid_to] -= settlement.amount

    results = []

    for user_id in participant_ids:
        user = get_user_by_id(db, user_id)

        results.append({
            "user_id": user_id,
            "name": user.name,
            "net_balance": balances[user_id]
        })

    return results
