import { api, type ApiResponse } from '../api';
import type { SelectProfileResult } from '../../types/profile';

export async function selectProfile(
  profileId: number,
): Promise<SelectProfileResult> {
  const response = await api.post<ApiResponse<SelectProfileResult>>(
    `/profiles/${profileId}/select`,
  );

  return response.data.data;
}
