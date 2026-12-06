import { apiRequest } from '@/lib/api';
import type { AuthUser, LoginResponse } from '@/lib/types';

type LoginInput = {
  email: string;
  password: string;
};

type RegisterInput = LoginInput & {
  displayName?: string;
};

export function loginAccount(input: LoginInput) {
  return apiRequest<LoginResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: input,
  });
}

export function registerAccount(input: RegisterInput) {
  return apiRequest<AuthUser>('/api/v1/auth/register', {
    method: 'POST',
    body: input,
  });
}

export function getCurrentUser(token: string) {
  return apiRequest<AuthUser>('/api/v1/auth/me', { token });
}
