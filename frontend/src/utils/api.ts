import { API_BASE_URL } from '@env';

const DEFAULT_API_BASE_URL = 'http://10.0.2.2:8080/api/v1';
const BASE_URL = API_BASE_URL || DEFAULT_API_BASE_URL;

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T;
}

export interface ProfileInfo {
  profileId: number;
  name: string;
  birthDate: string; // yyyy-MM-dd
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function createJsonHeaders(accessToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return headers;
}

export async function fetchProfileInfo(profileId: number, accessToken?: string): Promise<ProfileInfo> {
  const response = await fetch(`${BASE_URL}/profiles/${profileId}`, {
    headers: createJsonHeaders(accessToken),
  });
  
  const json: ApiResponse<ProfileInfo> = await response.json();
  
  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch profile info');
  }
  
  return json.data;
}

export async function verifyPin(pin: string, accessToken?: string): Promise<void> {
  const response = await fetch(`${BASE_URL}/users/me/pin/verify`, {
    body: JSON.stringify({ pin }),
    headers: createJsonHeaders(accessToken),
    method: 'POST',
  });

  const json: ApiResponse<null> = await response.json();

  if (json.status !== 200) {
    throw new Error(json.message || 'PIN 검증에 실패했습니다.');
  }
}

export async function updatePin(pin: string, accessToken?: string): Promise<void> {
  const response = await fetch(`${BASE_URL}/users/me/pin`, {
    body: JSON.stringify({ pin }),
    headers: createJsonHeaders(accessToken),
    method: 'PATCH',
  });

  const json: ApiResponse<null> = await response.json();

  if (json.status !== 200) {
    throw new Error(json.message || 'PIN을 설정하지 못했습니다.');
  }
}

export async function withdrawAccount(): Promise<void> {
  const response = await fetch(`${BASE_URL}/users/me`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('회원 탈퇴에 실패했습니다.');
  }
}
