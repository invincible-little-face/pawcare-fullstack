import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from my_cat_api.db.models.user import User


@pytest.mark.asyncio
async def test_register_login_and_me(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    email = f"auth-test-{uuid.uuid4().hex}@example.com"
    password = "StrongPass123!"

    register_response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email.upper(),
            "password": password,
            "displayName": "测试用户",
        },
    )

    assert register_response.status_code == 201
    register_body = register_response.json()
    assert register_body["email"] == email
    assert register_body["displayName"] == "测试用户"
    assert "password" not in register_body

    stored_user = await db_session.scalar(
        select(User).where(User.email == email)
    )
    assert stored_user is not None
    assert stored_user.password_hash != password
    assert stored_user.password_hash.startswith("$argon2")

    duplicate_response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": password,
        },
    )
    assert duplicate_response.status_code == 409

    wrong_password_response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": "WrongPass123!",
        },
    )
    assert wrong_password_response.status_code == 401

    login_response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )
    assert login_response.status_code == 200
    login_body = login_response.json()
    assert login_body["tokenType"] == "bearer"
    assert login_body["expiresIn"] > 0

    unauthorized_response = await client.get("/api/v1/auth/me")
    assert unauthorized_response.status_code == 401

    me_response = await client.get(
        "/api/v1/auth/me",
        headers={
            "Authorization": f"Bearer {login_body['accessToken']}"
        },
    )
    assert me_response.status_code == 200
    assert me_response.json()["id"] == str(stored_user.id)
