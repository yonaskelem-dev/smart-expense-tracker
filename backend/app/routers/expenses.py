
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.expense import ExpenseCreate, ExpenseResponse
from app.services.expense_service import (
    create_group_expense,
    update_group_expense
)
from app.repositories.expense_repository import (
    get_group_expenses,
    get_expense_by_id,
    delete_expense
)
from app.repositories.group_repository import is_group_member


router = APIRouter()


@router.post("/", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
def create_expense(
    data: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return create_group_expense(db, data, current_user.id)


@router.get("/group/{group_id}", response_model=list[ExpenseResponse])
def get_expenses(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not is_group_member(db, group_id, current_user.id):
        raise HTTPException(
            status_code=403,
            detail="You are not a group member"
        )

    return get_group_expenses(db, group_id)


@router.get("/{expense_id}", response_model=ExpenseResponse)
def get_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    expense = get_expense_by_id(db, expense_id)

    if not expense or not is_group_member(
        db, expense.group_id, current_user.id
    ):
        raise HTTPException(
            status_code=404,
            detail="Expense not found"
        )

    return expense


@router.put("/{expense_id}", response_model=ExpenseResponse)
def edit_expense(
    expense_id: int,
    data: ExpenseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    expense = get_expense_by_id(db, expense_id)

    if not expense or not is_group_member(
        db, expense.group_id, current_user.id
    ):
        raise HTTPException(
            status_code=404,
            detail="Expense not found"
        )

    return update_group_expense(
        db,
        expense,
        data,
        current_user.id
    )


@router.delete("/{expense_id}")
def remove_expense(
    expense_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    expense = get_expense_by_id(db, expense_id)

    if not expense or not is_group_member(
        db, expense.group_id, current_user.id
    ):
        raise HTTPException(
            status_code=404,
            detail="Expense not found"
        )

    if expense.paid_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Only the payer can delete this expense"
        )

    delete_expense(db, expense)

    return {"message": "Expense deleted successfully"}
