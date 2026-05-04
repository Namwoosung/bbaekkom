import { api, type ApiResponse } from '../api';
import type {
  UpdateProfilePayload,
  UpdateProfileResult,
} from '../../types/profile';

export async function updateProfile(
  profileId: number,
  payload: UpdateProfilePayload,
): Promise<UpdateProfileResult> {
  const response = await api.patch<ApiResponse<UpdateProfileResult>>(
    `/profiles/${profileId}`,
    payload,
  );

  return response.data.data;
}
