from datetime import date, datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

from pydantic import Field, model_validator

from my_cat_api.schemas.base import ApiModel

HealthRecordType = Literal[
    "weight",
    "vaccination",
    "deworming",
    "visit",
    "medication",
    "other",
]


class HealthRecordCreate(ApiModel):
    record_type: HealthRecordType
    title: str = Field(min_length=1, max_length=100)
    recorded_on: date
    weight_kg: Decimal | None = Field(default=None, gt=0, lt=1000)
    details: dict[str, Any] = Field(default_factory=dict)
    notes: str | None = Field(default=None, max_length=5000)
    next_due_on: date | None = None

    @model_validator(mode="after")
    def validate_weight_record(self) -> "HealthRecordCreate":
        if self.record_type == "weight" and self.weight_kg is None:
            raise ValueError("weightKg is required for weight records")
        return self


class HealthRecordUpdate(ApiModel):
    record_type: HealthRecordType | None = None
    title: str | None = Field(default=None, min_length=1, max_length=100)
    recorded_on: date | None = None
    weight_kg: Decimal | None = Field(default=None, gt=0, lt=1000)
    details: dict[str, Any] | None = None
    notes: str | None = Field(default=None, max_length=5000)
    next_due_on: date | None = None


class HealthRecordResponse(ApiModel):
    id: UUID
    cat_id: UUID
    record_type: HealthRecordType
    title: str
    recorded_on: date
    weight_kg: Decimal | None
    details: dict[str, Any]
    notes: str | None
    next_due_on: date | None
    created_at: datetime
    updated_at: datetime


class HealthRecordListResponse(ApiModel):
    items: list[HealthRecordResponse]
    page: int
    page_size: int
    total: int
