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

export async function getProfile(
  profileId: string,
  accessToken?: string,
): Promise<ProfileInfo> {
  const response = await api.get<ApiResponse<ProfileInfo>>(
    `/profiles/${profileId}`,
    { accessToken },
  );
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch profile info');
  }

  return json.data;
}
