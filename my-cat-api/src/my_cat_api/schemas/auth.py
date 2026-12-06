from datetime import datetime
from uuid import UUID

from pydantic import EmailStr, Field, SecretStr

from my_cat_api.schemas.base import ApiModel


class RegisterRequest(ApiModel):
    email: EmailStr
    password: SecretStr = Field(min_length=8, max_length=128)
    display_name: str | None = Field(default=None, min_length=1, max_length=50)


class LoginRequest(ApiModel):
    email: EmailStr
    password: SecretStr = Field(min_length=1, max_length=128)


class UserResponse(ApiModel):
    id: UUID
    email: EmailStr
    display_name: str | None
    created_at: datetime


class TokenResponse(ApiModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
