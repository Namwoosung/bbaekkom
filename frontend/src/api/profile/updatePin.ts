import { api, type ApiResponse } from '../api';

export async function updatePin(pin: string): Promise<null> {
  const response = await api.patch<ApiResponse<null>>(
    '/users/me/pin',
    { pin },
  );

  return response.data.data;
}
