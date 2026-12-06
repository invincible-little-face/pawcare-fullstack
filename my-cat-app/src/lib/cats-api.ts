import { apiRequest } from '@/lib/api';
import type {
  Cat,
  CatInput,
  CatListResponse,
  PickedAvatar,
} from '@/lib/types';

type ListCatsOptions = {
  q?: string;
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
};

export function listCats(
  token: string,
  options: ListCatsOptions = {},
) {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 50;
  const search = options.q ? `&q=${encodeURIComponent(options.q)}` : '';

  return apiRequest<CatListResponse>(
    `/api/v1/cats?page=${page}&pageSize=${pageSize}${search}`,
    {
      token,
      signal: options.signal,
    },
  );
}

export function getCat(
  token: string,
  catId: string,
  signal?: AbortSignal,
) {
  return apiRequest<Cat>(`/api/v1/cats/${catId}`, {
    token,
    signal,
  });
}

export function createCat(token: string, input: CatInput) {
  return apiRequest<Cat>('/api/v1/cats', {
    method: 'POST',
    token,
    body: input,
  });
}

export function updateCat(
  token: string,
  catId: string,
  input: Partial<CatInput>,
) {
  return apiRequest<Cat>(`/api/v1/cats/${catId}`, {
    method: 'PATCH',
    token,
    body: input,
  });
}

export function deleteCat(token: string, catId: string) {
  return apiRequest<void>(`/api/v1/cats/${catId}`, {
    method: 'DELETE',
    token,
  });
}

export function uploadCatAvatar(
  token: string,
  catId: string,
  avatar: PickedAvatar,
) {
  const formData = new FormData();
  formData.append(
    'file',
    {
      uri: avatar.uri,
      name: avatar.fileName || 'cat-avatar.jpg',
      type: avatar.mimeType || 'image/jpeg',
    } as unknown as Blob,
  );

  return apiRequest<Cat>(`/api/v1/cats/${catId}/avatar`, {
    method: 'POST',
    token,
    formData,
  });
}
