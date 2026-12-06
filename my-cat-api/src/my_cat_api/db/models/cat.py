from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from my_cat_api.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from my_cat_api.db.models.health_record import HealthRecord
    from my_cat_api.db.models.user import User


class Cat(TimestampMixin, Base):
    __tablename__ = "cats"
    __table_args__ = (
        CheckConstraint(
            "sex IN ('male', 'female', 'unknown')",
            name="sex_valid",
        ),
        Index(
            "ix_cats_owner_deleted_created",
            "owner_id",
            "deleted_at",
            "created_at",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    owner_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )
    sex: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        default="unknown",
        server_default=text("'unknown'"),
    )
    birth_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )
    breed: Mapped[str | None] = mapped_column(
        String(80),
        nullable=True,
    )
    is_neutered: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    avatar_url: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    notes: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )
    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    owner: Mapped[User] = relationship(back_populates="cats")
    health_records: Mapped[list[HealthRecord]] = relationship(
        back_populates="cat",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )