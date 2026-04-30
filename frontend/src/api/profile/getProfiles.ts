import { api, type ApiResponse } from '../api';
import type { ProfileSummary } from '../../types/profile';

export async function getProfiles(): Promise<ProfileSummary[]> {
  const response = await api.get<ApiResponse<ProfileSummary[]>>('/profiles');

  return response.data.data;
}
