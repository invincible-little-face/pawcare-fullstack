from fastapi import APIRouter

from my_cat_api.api.v1.ai import router as ai_router
from my_cat_api.api.v1.auth import router as auth_router
from my_cat_api.api.v1.avatars import router as avatars_router
from my_cat_api.api.v1.cats import router as cats_router
from my_cat_api.api.v1.health import router as health_router
from my_cat_api.api.v1.health_records import router as health_records_router

api_router = APIRouter()
api_router.include_router(
    ai_router,
    prefix="/ai",
    tags=["AI"],
)
api_router.include_router(
    auth_router,
    prefix="/auth",
    tags=["Auth"],
)
api_router.include_router(
    cats_router,
    prefix="/cats",
    tags=["Cats"],
)
api_router.include_router(
    avatars_router,
    tags=["Cats"],
)
api_router.include_router(
    health_records_router,
    tags=["Health Records"],
)
api_router.include_router(
    health_router,
    prefix="/health",
    tags=["Health"],
)
