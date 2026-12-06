from __future__ import annotations

import uuid
from datetime import date
from decimal import Decimal
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from my_cat_api.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from my_cat_api.db.models.cat import Cat


class HealthRecord(TimestampMixin, Base):
    __tablename__ = "health_records"
    __table_args__ = (
        CheckConstraint(
            "record_type IN ("
            "'weight', 'vaccination', 'deworming', "
            "'visit', 'medication', 'other'"
            ")",
            name="type_valid",
        ),
        CheckConstraint(
            "weight_kg IS NULL OR weight_kg > 0",
            name="weight_positive",
        ),
        Index(
            "ix_health_records_cat_recorded",
            "cat_id",
            "recorded_on",
        ),
        Index(
            "ix_health_records_type_recorded",
            "cat_id",
            "record_type",
            "recorded_on",
        ),
        Index(
            "ix_health_records_next_due",
            "next_due_on",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    cat_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cats.id", ondelete="CASCADE"),
        nullable=False,
    )
    record_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    recorded_on: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )
    weight_kg: Mapped[Decimal | None] = mapped_column(
        Numeric(5, 2),
        nullable=True,
    )
    details: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default=text("'{}'::jsonb"),
    )
    notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    next_due_on: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    cat: Mapped[Cat] = relationship(back_populates="health_records")