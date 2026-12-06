from datetime import UTC, datetime, timedelta
from uuid import UUID

import jwt
from jwt import InvalidTokenError
from pwdlib import PasswordHash

from my_cat_api.core.config import settings

password_hasher = PasswordHash.recommended()


class TokenValidationError(Exception):
    pass


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return password_hasher.verify(password, password_hash)


def create_access_token(user_id: UUID) -> tuple[str, int]:
    now = datetime.now(UTC)
    expires_delta = timedelta(minutes=settings.access_token_expire_minutes)
    expires_at = now + expires_delta

    payload = {
        "sub": str(user_id),
        "type": "access",
        "iat": now,
        "exp": expires_at,
    }
    token = jwt.encode(
        payload,
        settings.jwt_secret_key.get_secret_value(),
        algorithm=settings.jwt_algorithm,
    )

    return token, int(expires_delta.total_seconds())


def decode_access_token(token: str) -> UUID:
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret_key.get_secret_value(),
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "type", "iat", "exp"]},
        )
    except InvalidTokenError as exc:
        raise TokenValidationError("Invalid or expired token") from exc

    if payload.get("type") != "access":
        raise TokenValidationError("Invalid token type")

    subject = payload.get("sub")
    if not isinstance(subject, str):
        raise TokenValidationError("Invalid token subject")

    try:
        return UUID(subject)
    except ValueError as exc:
        raise TokenValidationError("Invalid token subject") from exc
