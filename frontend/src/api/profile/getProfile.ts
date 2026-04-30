import { api, type ApiResponse } from '../api';
import type { ProfileInfo } from '../../types/profile';

export async function getProfile(profileId: number): Promise<ProfileInfo> {
  const response = await api.get<ApiResponse<ProfileInfo>>(
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
