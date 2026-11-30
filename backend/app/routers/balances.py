
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.balance import GroupBalanceResponse, BalanceSummaryResponse
from app.services.balance_service import calculate_group_balances
from app.repositories.group_repository import get_user_groups


router = APIRouter()


@router.get("/group/{group_id}", response_model=GroupBalanceResponse)
def get_group_balance(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    balances = calculate_group_balances(
        db,
        group_id,
        current_user.id
    )

    return {
        "group_id": group_id,
        "balances": balances
    }


@router.get("/summary", response_model=BalanceSummaryResponse)
def get_balance_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    groups = get_user_groups(db, current_user.id)

    total_owed = Decimal("0.00")
    total_owe = Decimal("0.00")

    for group in groups:
        balances = calculate_group_balances(
            db,
            group.id,
            current_user.id
        )

        for balance in balances:
            if balance["user_id"] == current_user.id:
                net = balance["net_balance"]

                if net > 0:
                    total_owed += net
                elif net < 0:
                    total_owe += abs(net)

    return {
        "you_are_owed": total_owed,
        "you_owe": total_owe,
        "net_balance": total_owed - total_owe
    }
