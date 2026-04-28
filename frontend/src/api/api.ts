import { API_BASE_URL } from '@env';
import axios, { AxiosHeaders } from 'axios';
import {
  clearRefreshToken,
  getRefreshToken,
  saveRefreshToken,
} from '../services/authTokenStorage';
import { useAuthStore } from '../store/useAuthStore';

declare module 'axios' {
  export interface AxiosRequestConfig {
    accessToken?: string;
    skipAuthRefresh?: boolean;
    _retry?: boolean;
  }
}

export const BASE_URL = API_BASE_URL;

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

type TokenRefreshData = {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer' | string;
};

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const tokenRefreshClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshTokenRequest: Promise<TokenRefreshData> | null = null;

api.interceptors.request.use(config => {
  const accessToken = config.accessToken || useAuthStore.getState().accessToken;

  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return config;
});

async function requestTokenRefresh(refreshToken: string) {
  const response = await tokenRefreshClient.post<ApiResponse<TokenRefreshData>>(
    '/auth/token/refresh',
    { refreshToken },
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to refresh token');
  }

  return json.data;
}

async function clearAuthState() {
  useAuthStore.getState().clearAccessToken();
  await clearRefreshToken();
}

api.interceptors.response.use(
  response => response,
  async error => {
    if (!axios.isAxiosError(error) || !error.config) {
      return Promise.reject(error);
    }

    const originalRequest = error.config;
    const isUnauthorized = error.response?.status === 401;
    const isAuthRequest =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/token/refresh');

    if (
      !isUnauthorized ||
      originalRequest.skipAuthRefresh ||
      originalRequest._retry ||
      isAuthRequest
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const refreshToken = await getRefreshToken();

      if (!refreshToken) {
        await clearAuthState();
        return Promise.reject(error);
      }

      if (!refreshTokenRequest) {
        refreshTokenRequest = requestTokenRefresh(refreshToken).finally(() => {
          refreshTokenRequest = null;
        });
      }

      const refreshed = await refreshTokenRequest;

      useAuthStore.getState().setAccessToken(refreshed.accessToken);
      await saveRefreshToken(refreshed.refreshToken);

      originalRequest.headers = AxiosHeaders.from(originalRequest.headers);
      originalRequest.headers.set(
        'Authorization',
        `${refreshed.tokenType} ${refreshed.accessToken}`,
      );

      return api(originalRequest);
    } catch (refreshError) {
      await clearAuthState();
      return Promise.reject(refreshError);
    }
  },
);
