import uuid

import pytest
from httpx import AsyncClient


async def register_and_login(
    client: AsyncClient,
    email: str,
    display_name: str,
) -> str:
    password = "StrongPass123!"
    register_response = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": password,
            "displayName": display_name,
        },
    )
    assert register_response.status_code == 201

    login_response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )
    assert login_response.status_code == 200
    return login_response.json()["accessToken"]


@pytest.mark.asyncio
async def test_cat_crud_search_and_ownership(
    client: AsyncClient,
) -> None:
    first_email = f"cats-owner-{uuid.uuid4().hex}@example.com"
    second_email = f"other-owner-{uuid.uuid4().hex}@example.com"

    owner_token = await register_and_login(
        client,
        first_email,
        "猫咪主人",
    )
    other_token = await register_and_login(
        client,
        second_email,
        "其他用户",
    )
    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    other_headers = {"Authorization": f"Bearer {other_token}"}

    create_response = await client.post(
        "/api/v1/cats",
        headers=owner_headers,
        json={
            "name": "咪咪",
            "sex": "female",
            "birthDate": "2023-04-12",
            "breed": "中华田园猫",
            "isNeutered": True,
            "notes": "喜欢晒太阳",
        },
    )
    assert create_response.status_code == 201
    cat = create_response.json()
    cat_id = cat["id"]
    assert cat["name"] == "咪咪"
    assert cat["birthDate"] == "2023-04-12"
    assert cat["isNeutered"] is True

    list_response = await client.get(
        "/api/v1/cats",
        headers=owner_headers,
    )
    assert list_response.status_code == 200
    body = list_response.json()
    assert body["total"] == 1
    assert body["pageSize"] == 20
    assert body["items"][0]["id"] == cat_id

    detail_response = await client.get(
        f"/api/v1/cats/{cat_id}",
        headers=owner_headers,
    )
    assert detail_response.status_code == 200

    update_response = await client.patch(
        f"/api/v1/cats/{cat_id}",
        headers=owner_headers,
        json={
            "name": "咪咪公主",
            "notes": None,
        },
    )
    assert update_response.status_code == 200
    assert update_response.json()["name"] == "咪咪公主"
    assert update_response.json()["notes"] is None

    second_create_response = await client.post(
        "/api/v1/cats",
        headers=owner_headers,
        json={
            "name": "橘座",
            "sex": "male",
        },
    )
    assert second_create_response.status_code == 201
    second_cat_id = second_create_response.json()["id"]

    search_response = await client.get(
        "/api/v1/cats",
        headers=owner_headers,
        params={"q": "咪咪"},
    )
    assert search_response.status_code == 200
    assert search_response.json()["total"] == 1

    paginated_response = await client.get(
        "/api/v1/cats",
        headers=owner_headers,
        params={"page": 1, "pageSize": 1},
    )
    assert paginated_response.status_code == 200
    paginated_body = paginated_response.json()
    assert paginated_body["total"] == 2
    assert len(paginated_body["items"]) == 1

    forbidden_response = await client.get(
        f"/api/v1/cats/{cat_id}",
        headers=other_headers,
    )
    assert forbidden_response.status_code == 404

    empty_list_response = await client.get(
        "/api/v1/cats",
        headers=other_headers,
    )
    assert empty_list_response.status_code == 200
    assert empty_list_response.json()["total"] == 0

    delete_response = await client.delete(
        f"/api/v1/cats/{cat_id}",
        headers=owner_headers,
    )
    assert delete_response.status_code == 204

    second_delete_response = await client.delete(
        f"/api/v1/cats/{second_cat_id}",
        headers=owner_headers,
    )
    assert second_delete_response.status_code == 204

    missing_response = await client.get(
        f"/api/v1/cats/{cat_id}",
        headers=owner_headers,
    )
    assert missing_response.status_code == 404

    after_delete_response = await client.get(
        "/api/v1/cats",
        headers=owner_headers,
    )
    assert after_delete_response.status_code == 200
    assert after_delete_response.json()["total"] == 0
