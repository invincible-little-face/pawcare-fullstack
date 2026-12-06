from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from my_cat_api.core.config import settings
from my_cat_api.db.session import get_db

router = APIRouter()


@router.get("")
async def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
    }


@router.get("/db")
async def database_health_check(
    session: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, str]:
    result = await session.execute(
        text("SELECT current_database(), current_user")
    )
    database_name, user_name = result.one()

    return {
        "status": "ok",
        "database": str(database_name),
        "user": str(user_name),
    }