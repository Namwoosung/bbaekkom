import { API_BASE_URL } from '@env';

const DEFAULT_API_BASE_URL = 'http://10.0.2.2:8080/api/v1';
export const BASE_URL = API_BASE_URL || DEFAULT_API_BASE_URL;

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

type ApiRequestOptions = Omit<RequestInit, 'headers' | 'method'> & {
  accessToken?: string;
  headers?: Record<string, string>;
};

function createJsonHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return headers;
}

function request(
  path: string,
  method: string,
  options: ApiRequestOptions = {},
): Promise<Response> {
  const { accessToken, headers, ...requestOptions } = options;

  return fetch(`${BASE_URL}${path}`, {
    ...requestOptions,
    headers: {
      ...createJsonHeaders(accessToken),
      ...headers,
    },
    method,
  });
}

export const api = {
  delete: (path: string, options?: ApiRequestOptions) =>
    request(path, 'DELETE', options),
  get: (path: string, options?: ApiRequestOptions) =>
    request(path, 'GET', options),
  patch: (path: string, options?: ApiRequestOptions) =>
    request(path, 'PATCH', options),
  post: (path: string, options?: ApiRequestOptions) =>
    request(path, 'POST', options),
};
