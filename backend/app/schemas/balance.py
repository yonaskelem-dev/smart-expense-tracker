from decimal import Decimal
from pydantic import BaseModel

class MemberBalance(BaseModel):
    user_id: int
    name: str
    net_balance: Decimal

class GroupBalanceResponse(BaseModel):
    group_id: int
    balances: list[MemberBalance]

class BalanceSummaryResponse(BaseModel):
    you_are_owed: Decimal
    you_owe: Decimal
    net_balance: Decimal
