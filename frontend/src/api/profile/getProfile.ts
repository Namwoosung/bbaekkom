import { api, type ApiResponse } from '../../utils/api';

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

export async function getProfile(
  profileId: number,
  accessToken?: string,
): Promise<ProfileInfo> {
  const response = await api.get(`/profiles/${profileId}`, { accessToken });
  const json: ApiResponse<ProfileInfo> = await response.json();

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to fetch profile info');
  }

  return json.data;
}
