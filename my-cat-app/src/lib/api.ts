import Constants from 'expo-constants';
import { Platform } from 'react-native';

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];

export const API_BASE_URL =
  configuredApiUrl ??
  (expoHost
    ? `http://${expoHost}:8000`
    : Platform.OS === 'android'
      ? 'http://10.0.2.2:8000'
      : 'http://127.0.0.1:8000');

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  token?: string;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
};

type ErrorPayload = {
  detail?: string | Array<{ msg?: string }>;
};

function getErrorDetail(payload: ErrorPayload | null): string {
  if (!payload?.detail) {
    return '请求失败，请稍后重试';
  }

  if (typeof payload.detail === 'string') {
    return payload.detail;
  }

  return payload.detail
    .map((item) => item.msg)
    .filter(Boolean)
    .join('；');
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined && options.formData === undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.formData ??
        (options.body === undefined
          ? undefined
          : JSON.stringify(options.body)),
      signal: options.signal,
    });
  } catch (error) {
    console.error("【真实网络错误】", error);
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }
    throw new ApiError(
      '无法连接后端。请确认电脑与手机在同一 Wi-Fi，并且后端正在运行。',
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json().catch(() => null)) as
    | ErrorPayload
    | T
    | null;

  if (!response.ok) {
    throw new ApiError(
      getErrorDetail(payload as ErrorPayload | null),
      response.status,
    );
  }

  return payload as T;
}

export function resolveMediaUrl(value: string | null | undefined) {
  if (!value) {
    return null;
  }
  if (/^(https?:|file:|content:|data:)/i.test(value)) {
    return value;
  }
  return `${API_BASE_URL}${value.startsWith('/') ? '' : '/'}${value}`;
}

export function getFriendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return '邮箱或密码不正确，请重新输入';
    }
    if (error.status === 409) {
      return '这个邮箱已经注册过了';
    }
    return error.message;
  }

  if (error instanceof Error && error.name !== 'AbortError') {
    return error.message;
  }

  return '发生了意外错误，请稍后重试';
}
