from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from my_cat_api.core.security import TokenValidationError, decode_access_token
from my_cat_api.db.models.user import User
from my_cat_api.db.session import get_db

bearer_scheme = HTTPBearer(auto_error=False)


def unauthorized_exception() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
    session: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise unauthorized_exception()

    try:
        user_id = decode_access_token(credentials.credentials)
    except TokenValidationError as exc:
        raise unauthorized_exception() from exc

    user = await session.get(User, user_id)
    if user is None:
        raise unauthorized_exception()

    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
