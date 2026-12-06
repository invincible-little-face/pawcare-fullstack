import logging
from io import BytesIO
from pathlib import Path
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from my_cat_api.api.deps import CurrentUser
from my_cat_api.core.config import settings
from my_cat_api.db.models.cat import Cat
from my_cat_api.db.session import get_db
from my_cat_api.schemas.cat import CatResponse

logger = logging.getLogger(__name__)
router = APIRouter()


def process_avatar(content: bytes, target: Path) -> None:
    try:
        with Image.open(BytesIO(content)) as source:
            if source.width * source.height > 25_000_000:
                raise ValueError("Image dimensions are too large")
            image = ImageOps.exif_transpose(source).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="The uploaded file is not a supported image",
        ) from exc

    target.parent.mkdir(parents=True, exist_ok=True)
    image.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    image.save(
        target,
        format="JPEG",
        quality=86,
        optimize=True,
    )


def remove_old_avatar(avatar_url: str | None) -> None:
    managed_prefix = f"{settings.media_url_prefix.rstrip('/')}/avatars/"
    if not avatar_url or not avatar_url.startswith(managed_prefix):
        return

    relative_path = avatar_url[len(settings.media_url_prefix) :].lstrip("/")
    target = (settings.media_root / relative_path).resolve()
    media_root = settings.media_root.resolve()

    if not target.is_relative_to(media_root):
        logger.warning("Refused to delete avatar outside media root")
        return

    try:
        target.unlink(missing_ok=True)
    except OSError:
        logger.warning("Unable to delete previous avatar", exc_info=True)


@router.post(
    "/cats/{cat_id}/avatar",
    response_model=CatResponse,
)
async def upload_cat_avatar(
    cat_id: UUID,
    file: UploadFile,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Cat:
    cat = await session.scalar(
        select(Cat).where(
            Cat.id == cat_id,
            Cat.owner_id == current_user.id,
            Cat.deleted_at.is_(None),
        )
    )
    if cat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cat not found",
        )

    content = await file.read(settings.avatar_max_bytes + 1)
    if len(content) > settings.avatar_max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Avatar image must be 5 MB or smaller",
        )
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Avatar image is empty",
        )

    old_avatar_url = cat.avatar_url
    filename = f"{uuid4().hex}.jpg"
    relative_path = f"avatars/{current_user.id}/{filename}"
    target = settings.media_root / relative_path

    await run_in_threadpool(process_avatar, content, target)

    cat.avatar_url = (
        f"{settings.media_url_prefix.rstrip('/')}/{relative_path}"
    )
    try:
        await session.commit()
    except Exception:
        target.unlink(missing_ok=True)
        raise

    await session.refresh(cat)
    await run_in_threadpool(remove_old_avatar, old_avatar_url)
    return cat
