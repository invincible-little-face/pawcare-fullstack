from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from my_cat_api.schemas.base import ApiModel

CatSex = Literal["male", "female", "unknown"]


class CatCreate(ApiModel):
    name: str = Field(min_length=1, max_length=50)
    sex: CatSex = "unknown"
    birth_date: date | None = None
    breed: str | None = Field(default=None, max_length=80)
    is_neutered: bool = False
    avatar_url: str | None = Field(default=None, max_length=2048)
    notes: str | None = Field(default=None, max_length=2000)


class CatUpdate(ApiModel):
    name: str | None = Field(default=None, min_length=1, max_length=50)
    sex: CatSex | None = None
    birth_date: date | None = None
    breed: str | None = Field(default=None, max_length=80)
    is_neutered: bool | None = None
    avatar_url: str | None = Field(default=None, max_length=2048)
    notes: str | None = Field(default=None, max_length=2000)


class CatResponse(ApiModel):
    id: UUID
    name: str
    sex: CatSex
    birth_date: date | None
    breed: str | None
    is_neutered: bool
    avatar_url: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class CatListResponse(ApiModel):
    items: list[CatResponse]
    page: int
    page_size: int
    total: int
