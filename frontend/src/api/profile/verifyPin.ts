import { api, type ApiResponse } from '../api';

export async function verifyPin(pin: string): Promise<null> {
  const response = await api.post<ApiResponse<null>>(
    '/users/me/pin/verify',
    { pin },
  );

  return response.data.data;
}
