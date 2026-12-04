import uuid
from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Numeric, String, Text, func
from sqlalchemy.orm import relationship

from app.database import Base


class ScheduledCommitment(Base):
    __tablename__ = "scheduled_commitments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name = Column(String(150), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    # INCOME or EXPENSE
    direction = Column(String(10), nullable=False, default="EXPENSE")
    # ONCE, WEEKLY, BIWEEKLY, MONTHLY, YEARLY
    cadence = Column(String(20), nullable=False, default="MONTHLY")
    next_due_date = Column(Date, nullable=False, index=True)

    category_id = Column(
        String(36),
        ForeignKey("categories.id", ondelete="SET NULL"),
        nullable=True,
    )
    account_id = Column(
        String(36),
        ForeignKey("accounts.id", ondelete="SET NULL"),
        nullable=True,
    )

    is_active = Column(Boolean, nullable=False, default=True)
    note = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    # Relationships
    user = relationship("User", back_populates="commitments")
    category = relationship("Category")
    account = relationship("Account")
