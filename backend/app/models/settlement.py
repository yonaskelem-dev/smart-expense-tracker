from datetime import datetime
from decimal import Decimal
from sqlalchemy import DateTime, ForeignKey, Numeric, CheckConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Settlement(Base):
    __tablename__ = "settlements"

# Prevent zero or negative expenses.
# A user should not be able to record a repayment where they pay themselves.
# example:
# Abel pays Yonas 300 ETB → Allowed.
# Abel pays Abel 300 ETB → Not allowed.

    __table_args__ = (
        CheckConstraint("amount > 0", name="check_settlement_amount_positive"),
        CheckConstraint("paid_by != paid_to", name="check_settlement_different_users"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    group_id: Mapped[int] = mapped_column(
        ForeignKey("groups.id"),
        nullable=False
    )
    paid_by: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False
    )
    paid_to: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False
    )
    amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
