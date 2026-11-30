from sqlalchemy.orm import Session
from app.models.expense import Expense
from app.models.expense_split import ExpenseSplit

def create_expense(db: Session, expense_data: dict):
    try:
        expense = Expense(
            group_id=expense_data["group_id"],
            paid_by=expense_data["paid_by"],
            description=expense_data["description"],
            amount=expense_data["amount"],
            category=expense_data.get("category"),
            expense_date=expense_data["expense_date"]
        )

        db.add(expense)
        db.flush()

        for split in expense_data["splits"]:
            expense_split = ExpenseSplit(
                expense_id=expense.id,
                user_id=split["user_id"],
                amount=split["amount"]
            )

            db.add(expense_split)

        db.commit()
        db.refresh(expense)

        return expense

    except Exception:
        db.rollback()
        raise

def get_expense_by_id(db: Session, expense_id: int):
    return db.query(Expense).filter(
        Expense.id == expense_id
    ).first()

def get_group_expenses(db: Session, group_id: int):
    return db.query(Expense).filter(
        Expense.group_id == group_id
    ).all()

def get_expense_splits(db: Session, expense_id: int):
    return db.query(ExpenseSplit).filter(
        ExpenseSplit.expense_id == expense_id
    ).all()

def update_expense(db: Session, expense: Expense, expense_data: dict):
    try:
        for key, value in expense_data.items():
            if key in ["description", "amount", "category", "expense_date"]:
                setattr(expense, key, value)

        if "splits" in expense_data:
            db.query(ExpenseSplit).filter(
                ExpenseSplit.expense_id == expense.id
            ).delete()

            for split in expense_data["splits"]:
                expense_split = ExpenseSplit(
                    expense_id=expense.id,
                    user_id=split["user_id"],
                    amount=split["amount"]
                )

                db.add(expense_split)

        db.commit()
        db.refresh(expense)

        return expense

    except Exception:
        db.rollback()
        raise

def delete_expense(db: Session, expense: Expense):
    try:
        db.query(ExpenseSplit).filter(
            ExpenseSplit.expense_id == expense.id
        ).delete()

        db.delete(expense)
        db.commit()

        return expense

    except Exception:
        db.rollback()
        raise
