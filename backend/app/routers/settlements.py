from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.schemas.settlement import (
    SettlementCreate,
    SettlementResponse,
    EnrichedSettlementResponse,
    SettlementSuggestion
)
from app.services.settlement_service import (
    record_settlement,
    get_settlement_suggestions,
    get_user_settlement_history
)

router = APIRouter()

@router.post("/", response_model=SettlementResponse, status_code=status.HTTP_201_CREATED)
def create_new_settlement(
    data: SettlementCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return record_settlement(
        db,
        data.group_id,
        data.paid_to,
        data.amount,
        current_user.id
    )

@router.get("/my", response_model=list[EnrichedSettlementResponse])
def get_my_settlements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve settlement payments sent or received by the current user."""
    return get_user_settlement_history(db, current_user.id)

@router.get("/suggestions/{group_id}", response_model=list[SettlementSuggestion])
def get_suggestions(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_settlement_suggestions(
        db,
        group_id,
        current_user.id
    )
