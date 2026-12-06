import uuid

import pytest
from httpx import AsyncClient


async def register_and_login(client: AsyncClient, email: str) -> str:
    password = "StrongPass123!"
    register_response = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password},
    )
    assert register_response.status_code == 201

    login_response = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_response.status_code == 200
    return login_response.json()["accessToken"]


@pytest.mark.asyncio
async def test_health_record_crud_filter_and_ownership(
    client: AsyncClient,
) -> None:
    owner_token = await register_and_login(
        client,
        f"health-owner-{uuid.uuid4().hex}@example.com",
    )
    other_token = await register_and_login(
        client,
        f"health-other-{uuid.uuid4().hex}@example.com",
    )
    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    other_headers = {"Authorization": f"Bearer {other_token}"}

    cat_response = await client.post(
        "/api/v1/cats",
        headers=owner_headers,
        json={"name": "咪咪", "sex": "female"},
    )
    assert cat_response.status_code == 201
    cat_id = cat_response.json()["id"]

    vaccine_response = await client.post(
        f"/api/v1/cats/{cat_id}/health-records",
        headers=owner_headers,
        json={
            "recordType": "vaccination",
            "title": "猫三联加强针",
            "recordedOn": "2026-12-01",
            "details": {
                "vaccineName": "猫三联",
                "doseNumber": 2,
                "hospital": "安心宠物医院",
            },
            "nextDueOn": "2027-12-01",
        },
    )
    assert vaccine_response.status_code == 201
    assert vaccine_response.json()["details"]["vaccineName"] == "猫三联"

    visit_response = await client.post(
        f"/api/v1/cats/{cat_id}/health-records",
        headers=owner_headers,
        json={
            "recordType": "visit",
            "title": "呕吐就诊",
            "recordedOn": "2026-12-02",
            "details": {
                "hospital": "安心宠物医院",
                "symptoms": ["呕吐", "食欲下降"],
                "diagnosis": "急性胃肠炎",
                "treatment": "补液",
            },
            "notes": "医生建议观察两天",
            "nextDueOn": "2026-12-05",
        },
    )
    assert visit_response.status_code == 201
    visit = visit_response.json()
    record_id = visit["id"]

    weight_response = await client.post(
        f"/api/v1/cats/{cat_id}/health-records",
        headers=owner_headers,
        json={
            "recordType": "weight",
            "title": "日常称重",
            "recordedOn": "2026-12-02",
            "weightKg": 4.85,
        },
    )
    assert weight_response.status_code == 201
    assert float(weight_response.json()["weightKg"]) == 4.85

    missing_weight = await client.post(
        f"/api/v1/cats/{cat_id}/health-records",
        headers=owner_headers,
        json={
            "recordType": "weight",
            "title": "称重",
            "recordedOn": "2026-12-02",
        },
    )
    assert missing_weight.status_code == 422

    list_response = await client.get(
        f"/api/v1/cats/{cat_id}/health-records",
        headers=owner_headers,
    )
    assert list_response.status_code == 200
    assert list_response.json()["total"] == 3
    assert {
        item["recordType"] for item in list_response.json()["items"]
    } == {"vaccination", "visit", "weight"}

    filtered_response = await client.get(
        f"/api/v1/cats/{cat_id}/health-records",
        headers=owner_headers,
        params={"recordType": "vaccination"},
    )
    assert filtered_response.status_code == 200
    assert filtered_response.json()["total"] == 1

    update_response = await client.patch(
        f"/api/v1/health-records/{record_id}",
        headers=owner_headers,
        json={
            "title": "呕吐复诊",
            "details": {
                "hospital": "安心宠物医院",
                "diagnosis": "胃肠炎恢复中",
            },
        },
    )
    assert update_response.status_code == 200
    assert update_response.json()["title"] == "呕吐复诊"
    assert update_response.json()["details"]["diagnosis"] == "胃肠炎恢复中"

    forbidden_detail = await client.get(
        f"/api/v1/health-records/{record_id}",
        headers=other_headers,
    )
    assert forbidden_detail.status_code == 404

    forbidden_list = await client.get(
        f"/api/v1/cats/{cat_id}/health-records",
        headers=other_headers,
    )
    assert forbidden_list.status_code == 404

    delete_response = await client.delete(
        f"/api/v1/health-records/{record_id}",
        headers=owner_headers,
    )
    assert delete_response.status_code == 204

    missing_response = await client.get(
        f"/api/v1/health-records/{record_id}",
        headers=owner_headers,
    )
    assert missing_response.status_code == 404
