import { api, type ApiResponse } from '../api';
<<<<<<< HEAD
import type { ProfileDetail } from '../../types/profile';

export async function getProfile(profileId: number): Promise<ProfileDetail> {
  const response = await api.get<ApiResponse<ProfileDetail>>(
=======
import type { ProfileInfo } from '../../types/profile';

export async function getProfile(profileId: number): Promise<ProfileInfo> {
  const response = await api.get<ApiResponse<ProfileInfo>>(
>>>>>>> develop
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
