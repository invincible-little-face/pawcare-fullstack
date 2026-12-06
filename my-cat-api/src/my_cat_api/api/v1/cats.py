from datetime import UTC, datetime
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from my_cat_api.api.deps import CurrentUser
from my_cat_api.db.models.cat import Cat
from my_cat_api.db.models.user import User
from my_cat_api.db.session import get_db
from my_cat_api.schemas.cat import (
    CatCreate,
    CatListResponse,
    CatResponse,
    CatUpdate,
)

router = APIRouter()

CatSort = Literal[
    "updatedAt",
    "-updatedAt",
    "createdAt",
    "-createdAt",
    "name",
    "-name",
]


def normalize_search_term(value: str) -> str:
    return (
        value.replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )


async def get_owned_cat(
    session: AsyncSession,
    current_user: User,
    cat_id: UUID,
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
    return cat


@router.get("", response_model=CatListResponse)
async def list_cats(
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=100)] = 20,
    q: Annotated[str | None, Query(max_length=50)] = None,
    sort: Annotated[CatSort, Query()] = "-updatedAt",
) -> CatListResponse:
    filters = [
        Cat.owner_id == current_user.id,
        Cat.deleted_at.is_(None),
    ]

    if q:
        search_term = normalize_search_term(q)
        filters.append(
            Cat.name.ilike(f"%{search_term}%", escape="\\")
        )

    total = await session.scalar(
        select(func.count()).select_from(Cat).where(*filters)
    )

    sort_descending = sort.startswith("-")
    sort_field = sort.removeprefix("-")
    order_column = {
        "updatedAt": Cat.updated_at,
        "createdAt": Cat.created_at,
        "name": Cat.name,
    }[sort_field]

    if sort_descending:
        order_by = order_column.desc()
    else:
        order_by = order_column.asc()

    cats = (
        await session.scalars(
            select(Cat)
            .where(*filters)
            .order_by(order_by)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).all()

    return CatListResponse(
        items=[
            CatResponse.model_validate(cat)
            for cat in cats
        ],
        page=page,
        page_size=page_size,
        total=total or 0,
    )


@router.post(
    "",
    response_model=CatResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_cat(
    payload: CatCreate,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Cat:
    cat = Cat(
        owner_id=current_user.id,
        **payload.model_dump(),
    )
    session.add(cat)
    await session.commit()
    await session.refresh(cat)
    return cat


@router.get("/{cat_id}", response_model=CatResponse)
async def get_cat(
    cat_id: UUID,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Cat:
    return await get_owned_cat(session, current_user, cat_id)


@router.patch("/{cat_id}", response_model=CatResponse)
async def update_cat(
    cat_id: UUID,
    payload: CatUpdate,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Cat:
    cat = await get_owned_cat(session, current_user, cat_id)
    updates = payload.model_dump(exclude_unset=True)

    for required_field in ("name", "sex", "is_neutered"):
        if required_field in updates and updates[required_field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{required_field} cannot be null",
            )

    for field, value in updates.items():
        setattr(cat, field, value)

    await session.commit()
    await session.refresh(cat)
    return cat


@router.delete("/{cat_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_cat(
    cat_id: UUID,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    cat = await get_owned_cat(session, current_user, cat_id)
    cat.deleted_at = datetime.now(UTC)
    await session.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
