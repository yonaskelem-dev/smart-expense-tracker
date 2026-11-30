
from decimal import Decimal, ROUND_DOWN

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.expense_repository import (
    create_expense,
    update_expense
)
from app.repositories.group_repository import is_group_member


def calculate_splits(total: Decimal, split_type: str, splits: list):
    if split_type == "equal":
        if any(s.amount is not None or s.percentage is not None for s in splits):
            raise HTTPException(
                status_code=400,
                detail="Equal splits do not require amounts or percentages"
            )

        total_cents = int(total * 100)
        base_share, remainder = divmod(total_cents, len(splits))

        return [
            {
                "user_id": split.user_id,
                "amount": Decimal(base_share + (1 if i < remainder else 0)) / 100
            }
            for i, split in enumerate(splits)
        ]

    if split_type == "exact":
        if any(s.amount is None or s.percentage is not None for s in splits):
            raise HTTPException(
                status_code=400,
                detail="Every exact split must have an amount only"
            )

        if sum((s.amount for s in splits), Decimal("0")) != total:
            raise HTTPException(
                status_code=400,
                detail="Split amounts must equal the expense total"
            )

        return [
            {"user_id": s.user_id, "amount": s.amount}
            for s in splits
        ]

    if split_type == "percentage":
        if any(s.percentage is None or s.amount is not None for s in splits):
            raise HTTPException(
                status_code=400,
                detail="Every percentage split must have a percentage only"
            )

        percentage_total = sum(
            (s.percentage for s in splits),
            Decimal("0")
        )

        if percentage_total != Decimal("100"):
            raise HTTPException(
                status_code=400,
                detail="Percentages must add up to 100"
            )

        amounts = [
            (total * s.percentage / 100).quantize(
                Decimal("0.01"),
                rounding=ROUND_DOWN
            )
            for s in splits
        ]

        remaining_cents = int((total - sum(amounts)) * 100)

        for i in range(remaining_cents):
            amounts[i] += Decimal("0.01")

        return [
            {"user_id": s.user_id, "amount": amounts[i]}
            for i, s in enumerate(splits)
        ]

    raise HTTPException(
        status_code=400,
        detail="Invalid split type"
    )


def create_group_expense(db: Session, expense_data, current_user_id: int):
    if not is_group_member(db, expense_data.group_id, current_user_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this group"
        )

    user_ids = [s.user_id for s in expense_data.splits]

    if len(user_ids) != len(set(user_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate users are not allowed in splits"
        )

    for user_id in user_ids:
        if not is_group_member(db, expense_data.group_id, user_id):
            raise HTTPException(
                status_code=400,
                detail=f"User {user_id} is not a member of this group"
            )

    calculated_splits = calculate_splits(
        expense_data.amount,
        expense_data.split_type,
        expense_data.splits
    )

    data = {
        "group_id": expense_data.group_id,
        "paid_by": current_user_id,
        "description": expense_data.description,
        "amount": expense_data.amount,
        "category": expense_data.category,
        "expense_date": expense_data.expense_date,
        "splits": calculated_splits
    }

    return create_expense(db, data)


def update_group_expense(db: Session, expense, expense_data, current_user_id: int):
    if expense.paid_by != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the payer can update this expense"
        )

    if expense.group_id != expense_data.group_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot move an expense to another group"
        )

    user_ids = [s.user_id for s in expense_data.splits]

    if len(user_ids) != len(set(user_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate users are not allowed in splits"
        )

    for user_id in user_ids:
        if not is_group_member(db, expense.group_id, user_id):
            raise HTTPException(
                status_code=400,
                detail=f"User {user_id} is not a member of this group"
            )

    calculated_splits = calculate_splits(
        expense_data.amount,
        expense_data.split_type,
        expense_data.splits
    )

    data = {
        "description": expense_data.description,
        "amount": expense_data.amount,
        "category": expense_data.category,
        "expense_date": expense_data.expense_date,
        "splits": calculated_splits
    }

    return update_expense(db, expense, data)
