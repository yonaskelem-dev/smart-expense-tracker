from decimal import Decimal
from sqlalchemy.orm import Session
from app.models.settlement import Settlement

def create_settlement(
    db: Session,
    group_id: int,
    paid_by: int,
    paid_to: int,
    amount: Decimal
):
    try:
        settlement = Settlement(
            group_id=group_id,
            paid_by=paid_by,
            paid_to=paid_to,
            amount=amount
        )

        db.add(settlement)
        db.commit()
        db.refresh(settlement)

        return settlement

    except Exception:
        db.rollback()
        raise

def get_settlement_by_id(db: Session, settlement_id: int):
    return db.query(Settlement).filter(
        Settlement.id == settlement_id
    ).first()

def get_group_settlements(db: Session, group_id: int):
    return db.query(Settlement).filter(
        Settlement.group_id == group_id
    ).all()

def get_user_settlements(db: Session, user_id: int):
    return db.query(Settlement).filter(
        (Settlement.paid_by == user_id) |
        (Settlement.paid_to == user_id)
    ).all()
