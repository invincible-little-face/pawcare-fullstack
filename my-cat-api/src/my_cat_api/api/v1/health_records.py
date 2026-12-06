from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from my_cat_api.api.deps import CurrentUser
from my_cat_api.db.models.cat import Cat
from my_cat_api.db.models.health_record import HealthRecord
from my_cat_api.db.session import get_db
from my_cat_api.schemas.health_record import (
    HealthRecordCreate,
    HealthRecordListResponse,
    HealthRecordResponse,
    HealthRecordType,
    HealthRecordUpdate,
)

router = APIRouter()


async def get_owned_cat(
    session: AsyncSession,
    user_id: UUID,
    cat_id: UUID,
) -> Cat:
    cat = await session.scalar(
        select(Cat).where(
            Cat.id == cat_id,
            Cat.owner_id == user_id,
            Cat.deleted_at.is_(None),
        )
    )
    if cat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cat not found",
        )
    return cat


async def get_owned_record(
    session: AsyncSession,
    user_id: UUID,
    record_id: UUID,
) -> HealthRecord:
    record = await session.scalar(
        select(HealthRecord)
        .join(Cat, HealthRecord.cat_id == Cat.id)
        .where(
            HealthRecord.id == record_id,
            Cat.owner_id == user_id,
            Cat.deleted_at.is_(None),
        )
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Health record not found",
        )
    return record


@router.get(
    "/cats/{cat_id}/health-records",
    response_model=HealthRecordListResponse,
)
async def list_health_records(
    cat_id: UUID,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=100)] = 50,
    record_type: Annotated[
        HealthRecordType | None,
        Query(alias="recordType"),
    ] = None,
) -> HealthRecordListResponse:
    await get_owned_cat(session, current_user.id, cat_id)

    filters = [HealthRecord.cat_id == cat_id]
    if record_type is not None:
        filters.append(HealthRecord.record_type == record_type)

    total = await session.scalar(
        select(func.count())
        .select_from(HealthRecord)
        .where(*filters)
    )
    records = (
        await session.scalars(
            select(HealthRecord)
            .where(*filters)
            .order_by(
                HealthRecord.recorded_on.desc(),
                HealthRecord.created_at.desc(),
            )
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    ).all()

    return HealthRecordListResponse(
        items=[
            HealthRecordResponse.model_validate(record)
            for record in records
        ],
        page=page,
        page_size=page_size,
        total=total or 0,
    )


@router.post(
    "/cats/{cat_id}/health-records",
    response_model=HealthRecordResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_health_record(
    cat_id: UUID,
    payload: HealthRecordCreate,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> HealthRecord:
    cat = await get_owned_cat(session, current_user.id, cat_id)
    record = HealthRecord(
        cat_id=cat.id,
        **payload.model_dump(),
    )
    session.add(record)
    await session.commit()
    await session.refresh(record)
    return record


@router.get(
    "/health-records/{record_id}",
    response_model=HealthRecordResponse,
)
async def get_health_record(
    record_id: UUID,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> HealthRecord:
    return await get_owned_record(
        session,
        current_user.id,
        record_id,
    )


@router.patch(
    "/health-records/{record_id}",
    response_model=HealthRecordResponse,
)
async def update_health_record(
    record_id: UUID,
    payload: HealthRecordUpdate,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> HealthRecord:
    record = await get_owned_record(
        session,
        current_user.id,
        record_id,
    )
    updates = payload.model_dump(exclude_unset=True)

    for required_field in ("record_type", "title", "recorded_on", "details"):
        if required_field in updates and updates[required_field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{required_field} cannot be null",
            )

    for field, value in updates.items():
        setattr(record, field, value)

    if record.record_type == "weight" and record.weight_kg is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="weightKg is required for weight records",
        )

    await session.commit()
    await session.refresh(record)
    return record


@router.delete(
    "/health-records/{record_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_health_record(
    record_id: UUID,
    current_user: CurrentUser,
    session: Annotated[AsyncSession, Depends(get_db)],
) -> Response:
    record = await get_owned_record(
        session,
        current_user.id,
        record_id,
    )
    await session.delete(record)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
