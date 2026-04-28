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

  if (__DEV__) {
    console.log('[API Request]', {
      baseURL: config.baseURL,
      method: config.method,
      url: config.url,
    });
  }

  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    if (__DEV__) {
      console.log('[API Error]', {
        baseURL: error.config?.baseURL,
        code: error.code,
        message: error.message,
        method: error.config?.method,
        status: error.response?.status,
        url: error.config?.url,
      });
    }

    return Promise.reject(error);
  },
);
