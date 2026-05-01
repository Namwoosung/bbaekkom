import { api, type ApiResponse } from '../api';
import type {
  UpdateMyPageProfilePayload,
  UpdateMyPageProfileResult,
} from '../../types/mypage';

export async function updateMyPageProfile(
  profileId: number,
  payload: UpdateMyPageProfilePayload,
): Promise<UpdateMyPageProfileResult> {
  const response = await api.patch<ApiResponse<UpdateMyPageProfileResult>>(
    `/profiles/${profileId}`,
    payload,
  );

  return response.data.data;
}
