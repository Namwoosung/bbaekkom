import { api, type ApiResponse } from '../api';
import type { DeleteProfileResult } from '../../types/profile';

export async function deleteProfile(
  profileId: number,
): Promise<DeleteProfileResult> {
  const response = await api.delete<ApiResponse<DeleteProfileResult>>(
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
