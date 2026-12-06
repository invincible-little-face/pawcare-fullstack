from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from my_cat_api.schemas.base import ApiModel


class AiChatRequest(ApiModel):
    message: str = Field(min_length=1, max_length=4000)
    conversation_id: UUID | None = None
    cat_id: UUID | None = None


class AiMessageResponse(ApiModel):
    id: UUID
    role: Literal["user", "assistant"]
    content: str
    model: str | None
    created_at: datetime


class AiConversationSummary(ApiModel):
    id: UUID
    title: str
    cat_id: UUID | None
    cat_name: str | None
    created_at: datetime
    updated_at: datetime


class AiConversationDetail(AiConversationSummary):
    messages: list[AiMessageResponse]


class AiChatResponse(ApiModel):
    conversation: AiConversationSummary
    user_message: AiMessageResponse
    assistant_message: AiMessageResponse
