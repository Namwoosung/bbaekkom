import { api, type ApiResponse } from '../api';

export async function withdrawAccount(): Promise<null> {
  const response = await api.delete<ApiResponse<null>>('/users/me');

  return response.data.data;
}
