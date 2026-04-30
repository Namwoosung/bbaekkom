import { api, type ApiResponse } from '../api';
import type { ProfileDetail } from '../../types/profile';

export async function getProfile(profileId: number): Promise<ProfileDetail> {
  const response = await api.get<ApiResponse<ProfileDetail>>(
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
