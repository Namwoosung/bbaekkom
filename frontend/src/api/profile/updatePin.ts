import { api, type ApiResponse } from '../api';

export async function updatePin(
  pin: string,
  accessToken?: string,
): Promise<void> {
  const response = await api.patch<ApiResponse<null>>(
    '/users/me/pin',
    { pin },
    { accessToken },
  );

  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'PIN을 설정하지 못했습니다.');
  }
}
