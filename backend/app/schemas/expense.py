
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field


class ExpenseSplitCreate(BaseModel):
    user_id: int
    amount: Decimal | None = Field(default=None, gt=0)
    percentage: Decimal | None = Field(default=None, gt=0, le=100)


class ExpenseCreate(BaseModel):
    group_id: int
    description: str = Field(min_length=2, max_length=255)
    amount: Decimal = Field(gt=0)
    category: str | None = None
    expense_date: datetime
    split_type: Literal["equal", "exact", "percentage"]
    splits: list[ExpenseSplitCreate] = Field(min_length=1)


class ExpenseResponse(BaseModel):
    id: int
    group_id: int
    paid_by: int
    description: str
    amount: Decimal
    category: str | None
    expense_date: datetime
    created_at: datetime

    model_config = {"from_attributes": True}
