import { api, type ApiResponse } from '../utils/api';

export async function verifyPin(
  pin: string,
  accessToken?: string,
): Promise<void> {
  const response = await api.post('/users/me/pin/verify', {
    accessToken,
    body: JSON.stringify({ pin }),
  });

  const json: ApiResponse<null> = await response.json();

  if (json.status !== 200) {
    throw new Error(json.message || 'PIN 검증에 실패했습니다.');
  }
}

export async function updatePin(
  pin: string,
  accessToken?: string,
): Promise<void> {
  const response = await api.patch('/users/me/pin', {
    accessToken,
    body: JSON.stringify({ pin }),
  });

  const json: ApiResponse<null> = await response.json();

  if (json.status !== 200) {
    throw new Error(json.message || 'PIN을 설정하지 못했습니다.');
  }
}

export async function withdrawAccount(): Promise<void> {
  const response = await api.delete('/users/me');

  if (!response.ok) {
    throw new Error('회원 탈퇴에 실패했습니다.');
  }
}
