import { API_BASE_URL } from '@env';
import axios from 'axios';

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
  if (config.accessToken) {
    config.headers.set('Authorization', `Bearer ${config.accessToken}`);
  }

  return config;
});
