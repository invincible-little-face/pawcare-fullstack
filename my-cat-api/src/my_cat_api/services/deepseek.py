from dataclasses import dataclass

import httpx

from my_cat_api.core.config import settings


@dataclass(frozen=True)
class DeepSeekReply:
    content: str
    model: str
    input_tokens: int | None
    output_tokens: int | None


class AiProviderError(Exception):
    pass


async def ask_deepseek(
    messages: list[dict[str, str]],
) -> DeepSeekReply:
    api_key = settings.deepseek_api_key
    if api_key is None or not api_key.get_secret_value().strip():
        raise AiProviderError("DeepSeek API key is not configured")

    endpoint = (
        f"{settings.deepseek_base_url.rstrip('/')}/chat/completions"
    )
    request_body = {
        "model": settings.deepseek_model,
        "messages": messages,
        "temperature": 0.4,
        "max_tokens": settings.ai_max_output_tokens,
        "stream": False,
    }

    try:
        async with httpx.AsyncClient(
            timeout=settings.deepseek_timeout_seconds,
        ) as client:
            response = await client.post(
                endpoint,
                headers={
                    "Authorization": (
                        f"Bearer {api_key.get_secret_value()}"
                    ),
                    "Content-Type": "application/json",
                },
                json=request_body,
            )
    except httpx.HTTPError as exc:
        raise AiProviderError("DeepSeek request failed") from exc

    if response.is_error:
        raise AiProviderError(
            f"DeepSeek returned HTTP {response.status_code}"
        )

    try:
        payload = response.json()
        content = payload["choices"][0]["message"]["content"]
        usage = payload.get("usage") or {}
        model = payload.get("model") or settings.deepseek_model
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise AiProviderError(
            "DeepSeek returned an invalid response"
        ) from exc

    if not isinstance(content, str) or not content.strip():
        raise AiProviderError("DeepSeek returned an empty answer")

    input_tokens = usage.get("prompt_tokens")
    output_tokens = usage.get("completion_tokens")

    return DeepSeekReply(
        content=content.strip(),
        model=str(model),
        input_tokens=(
            input_tokens if isinstance(input_tokens, int) else None
        ),
        output_tokens=(
            output_tokens if isinstance(output_tokens, int) else None
        ),
    )
