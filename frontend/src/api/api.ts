import { API_BASE_URL } from '@env';
import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

declare module 'axios' {
  export interface AxiosRequestConfig {
    accessToken?: string;
  }
}

export const BASE_URL = API_BASE_URL;

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(config => {
  const accessToken = config.accessToken || useAuthStore.getState().accessToken;

  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return config;
});
