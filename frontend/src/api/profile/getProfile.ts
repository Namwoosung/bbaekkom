import { api, type ApiResponse } from '../api';

export interface ProfileInfo {
  profileId: number;
  name: string;
  birthDate: string; // yyyy-MM-dd
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function getProfile(profileId: number): Promise<ProfileInfo> {
  const response = await api.get<ApiResponse<ProfileInfo>>(
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
