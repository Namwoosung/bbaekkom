import { api, type ApiResponse } from '../api';
import type {
  CreateProfilePayload,
  CreateProfileResult,
} from '../../types/profile';

export async function createProfile(
  payload: CreateProfilePayload,
): Promise<CreateProfileResult> {
  const response = await api.post<ApiResponse<CreateProfileResult>>(
    '/profiles',
    payload,
  );

  return response.data.data;
}
