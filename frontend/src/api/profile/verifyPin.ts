import { api, type ApiResponse } from '../api';

export async function verifyPin(
  pin: string,
  accessToken?: string,
): Promise<void> {
  const response = await api.post<ApiResponse<null>>(
    '/users/me/pin/verify',
    { pin },
    { accessToken },
  );

  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'PIN 검증에 실패했습니다.');
  }
}
