import uuid

import pytest
from httpx import AsyncClient

from my_cat_api.services.deepseek import AiProviderError, DeepSeekReply


async def register_and_login(
    client: AsyncClient,
    email: str,
) -> str:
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
async def test_ai_conversation_context_history_and_ownership(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls: list[list[dict[str, str]]] = []

    async def fake_ask_deepseek(
        messages: list[dict[str, str]],
    ) -> DeepSeekReply:
        calls.append(messages)
        return DeepSeekReply(
            content="先观察饮水和精神状态，如果持续异常请联系兽医。",
            model="deepseek-chat",
            input_tokens=60,
            output_tokens=28,
        )

    monkeypatch.setattr(
        "my_cat_api.api.v1.ai.ask_deepseek",
        fake_ask_deepseek,
    )

    owner_token = await register_and_login(
        client,
        f"ai-owner-{uuid.uuid4().hex}@example.com",
    )
    other_token = await register_and_login(
        client,
        f"ai-other-{uuid.uuid4().hex}@example.com",
    )
    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    other_headers = {"Authorization": f"Bearer {other_token}"}

    cat_response = await client.post(
        "/api/v1/cats",
        headers=owner_headers,
        json={
            "name": "咪咪",
            "sex": "female",
            "breed": "中华田园猫",
            "isNeutered": True,
            "notes": "最近饮水量偏少",
        },
    )
    assert cat_response.status_code == 201
    cat_id = cat_response.json()["id"]

    first_chat = await client.post(
        "/api/v1/ai/chat",
        headers=owner_headers,
        json={
            "message": "咪咪最近喝水少，我需要观察什么？",
            "catId": cat_id,
        },
    )
    assert first_chat.status_code == 200
    first_body = first_chat.json()
    conversation_id = first_body["conversation"]["id"]
    assert first_body["conversation"]["catName"] == "咪咪"
    assert first_body["userMessage"]["role"] == "user"
    assert first_body["assistantMessage"]["role"] == "assistant"
    assert first_body["assistantMessage"]["model"] == "deepseek-chat"
    assert "咪咪" in calls[0][0]["content"]

    second_chat = await client.post(
        "/api/v1/ai/chat",
        headers=owner_headers,
        json={
            "message": "那今天需要记录哪些数据？",
            "conversationId": conversation_id,
        },
    )
    assert second_chat.status_code == 200
    assert any(
        message["content"] == "咪咪最近喝水少，我需要观察什么？"
        for message in calls[1]
    )

    list_response = await client.get(
        "/api/v1/ai/conversations",
        headers=owner_headers,
    )
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    detail_response = await client.get(
        f"/api/v1/ai/conversations/{conversation_id}",
        headers=owner_headers,
    )
    assert detail_response.status_code == 200
    messages = detail_response.json()["messages"]
    assert [message["role"] for message in messages] == [
        "user",
        "assistant",
        "user",
        "assistant",
    ]

    forbidden_detail = await client.get(
        f"/api/v1/ai/conversations/{conversation_id}",
        headers=other_headers,
    )
    assert forbidden_detail.status_code == 404

    forbidden_cat = await client.post(
        "/api/v1/ai/chat",
        headers=other_headers,
        json={"message": "帮我看看这只猫", "catId": cat_id},
    )
    assert forbidden_cat.status_code == 404

    delete_response = await client.delete(
        f"/api/v1/ai/conversations/{conversation_id}",
        headers=owner_headers,
    )
    assert delete_response.status_code == 204

    missing_response = await client.get(
        f"/api/v1/ai/conversations/{conversation_id}",
        headers=owner_headers,
    )
    assert missing_response.status_code == 404


@pytest.mark.asyncio
async def test_ai_provider_failure_does_not_create_conversation(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    token = await register_and_login(
        client,
        f"ai-failure-{uuid.uuid4().hex}@example.com",
    )
    headers = {"Authorization": f"Bearer {token}"}

    async def failing_ai(
        messages: list[dict[str, str]],
    ) -> DeepSeekReply:
        raise AiProviderError("provider unavailable")

    monkeypatch.setattr(
        "my_cat_api.api.v1.ai.ask_deepseek",
        failing_ai,
    )

    response = await client.post(
        "/api/v1/ai/chat",
        headers=headers,
        json={"message": "你好"},
    )
    assert response.status_code == 502

    list_response = await client.get(
        "/api/v1/ai/conversations",
        headers=headers,
    )
    assert list_response.status_code == 200
    assert list_response.json() == []
