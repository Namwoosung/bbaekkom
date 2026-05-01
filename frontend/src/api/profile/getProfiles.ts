import { api, type ApiResponse } from '../api';
import type { ProfileSummary } from '../../types/profile';

export async function getProfiles(
  accessToken?: string,
): Promise<ProfileSummary[]> {
  const response = await api.get<ApiResponse<ProfileSummary[]>>('/profiles', {
    accessToken,
  });

  return response.data.data;
}
