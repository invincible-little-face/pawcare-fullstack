import uuid
from io import BytesIO
from pathlib import Path

import pytest
from httpx import AsyncClient
from PIL import Image

from my_cat_api.core.config import settings


async def register_and_login(client: AsyncClient, email: str) -> str:
    password = "StrongPass123!"
    response = await client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password},
    )
    assert response.status_code == 201

    response = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200
    return response.json()["accessToken"]


def make_test_image() -> bytes:
    output = BytesIO()
    Image.new("RGB", (1280, 960), color=(75, 130, 110)).save(
        output,
        format="PNG",
    )
    return output.getvalue()


@pytest.mark.asyncio
async def test_avatar_upload_replaces_file_and_checks_owner(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> None:
    media_root = tmp_path / "media"
    monkeypatch.setattr(settings, "media_root", media_root)

    owner_token = await register_and_login(
        client,
        f"avatar-owner-{uuid.uuid4().hex}@example.com",
    )
    other_token = await register_and_login(
        client,
        f"avatar-other-{uuid.uuid4().hex}@example.com",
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

    first_upload = await client.post(
        f"/api/v1/cats/{cat_id}/avatar",
        headers=owner_headers,
        files={"file": ("avatar.png", make_test_image(), "image/png")},
    )
    assert first_upload.status_code == 200
    first_url = first_upload.json()["avatarUrl"]
    assert first_url.startswith("/media/avatars/")

    first_file = media_root / first_url.removeprefix("/media/").lstrip("/")
    assert first_file.exists()
    with Image.open(first_file) as uploaded:
        assert max(uploaded.size) <= 1024

    second_upload = await client.post(
        f"/api/v1/cats/{cat_id}/avatar",
        headers=owner_headers,
        files={"file": ("avatar.png", make_test_image(), "image/png")},
    )
    assert second_upload.status_code == 200
    assert second_upload.json()["avatarUrl"] != first_url
    assert not first_file.exists()

    forbidden_upload = await client.post(
        f"/api/v1/cats/{cat_id}/avatar",
        headers=other_headers,
        files={"file": ("avatar.png", make_test_image(), "image/png")},
    )
    assert forbidden_upload.status_code == 404

    invalid_upload = await client.post(
        f"/api/v1/cats/{cat_id}/avatar",
        headers=owner_headers,
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )
    assert invalid_upload.status_code == 415
