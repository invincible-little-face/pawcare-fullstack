from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from my_cat_api.api.deps import CurrentUser, unauthorized_exception
from my_cat_api.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from my_cat_api.db.models.user import User
from my_cat_api.db.session import get_db
from my_cat_api.schemas.auth import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)

router = APIRouter()


def normalize_email(email: str) -> str:
    return email.strip().lower()


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register(
    payload: RegisterRequest,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    email = normalize_email(str(payload.email))
    existing_user_id = await session.scalar(
        select(User.id).where(User.email == email)
    )
    if existing_user_id is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    password_hash = await run_in_threadpool(
        hash_password,
        payload.password.get_secret_value(),
    )
    user = User(
        email=email,
        password_hash=password_hash,
        display_name=payload.display_name,
    )
    session.add(user)

    try:
        await session.commit()
    except IntegrityError as exc:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from exc

    await session.refresh(user)
    return user


@router.post("/login", response_model=TokenResponse)
async def login(
    payload: LoginRequest,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> TokenResponse:
    email = normalize_email(str(payload.email))
    user = await session.scalar(select(User).where(User.email == email))

    if user is None:
        raise unauthorized_exception()

    password_is_valid = await run_in_threadpool(
        verify_password,
        payload.password.get_secret_value(),
        user.password_hash,
    )
    if not password_is_valid:
        raise unauthorized_exception()

    access_token, expires_in = create_access_token(user.id)
    return TokenResponse(
        access_token=access_token,
        expires_in=expires_in,
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: CurrentUser) -> User:
    return current_user
