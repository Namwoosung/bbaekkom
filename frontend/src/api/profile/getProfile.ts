import { api, type ApiResponse } from '../api';

export interface ProfileInfo {
  profileId: string;
  name: string;
  birthDate: string; // yyyy-MM-dd
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

<<<<<<< HEAD
export async function getProfile(
  profileId: string,
  accessToken?: string,
): Promise<ProfileInfo> {
=======
export async function getProfile(profileId: number): Promise<ProfileInfo> {
>>>>>>> develop
  const response = await api.get<ApiResponse<ProfileInfo>>(
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
