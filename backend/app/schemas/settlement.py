from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field

class SettlementCreate(BaseModel):
    group_id: int
    paid_to: int
    amount: Decimal = Field(gt=0)

class SettlementResponse(BaseModel):
    id: int
    group_id: int
    paid_by: int
    paid_to: int
    amount: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class EnrichedSettlementResponse(BaseModel):
    id: int
    group_id: int
    group_name: str
    paid_by: int
    paid_by_name: str
    paid_to: int
    paid_to_name: str
    amount: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class SettlementSuggestion(BaseModel):
    from_user_id: int
    from_user_name: str
    to_user_id: int
    to_user_name: str
    amount: Decimal
