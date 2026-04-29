import { API_BASE_URL } from '@env';
import axios from 'axios';

export const tokenRefreshClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});
