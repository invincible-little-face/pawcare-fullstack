import { apiRequest } from '@/lib/api';
import type {
  AiChatResponse,
  AiConversation,
  AiConversationSummary,
} from '@/lib/types';

export function listAiConversations(token: string) {
  return apiRequest<AiConversationSummary[]>(
    '/api/v1/ai/conversations',
    { token },
  );
}

export function getAiConversation(
  token: string,
  conversationId: string,
) {
  return apiRequest<AiConversation>(
    `/api/v1/ai/conversations/${conversationId}`,
    { token },
  );
}

export function sendAiMessage(
  token: string,
  input: {
    message: string;
    conversationId?: string;
    catId?: string;
  },
) {
  return apiRequest<AiChatResponse>('/api/v1/ai/chat', {
    method: 'POST',
    token,
    body: input,
  });
}

export function deleteAiConversation(
  token: string,
  conversationId: string,
) {
  return apiRequest<void>(
    `/api/v1/ai/conversations/${conversationId}`,
    {
      method: 'DELETE',
      token,
    },
  );
}
