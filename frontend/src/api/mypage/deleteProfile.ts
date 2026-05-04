import { api, type ApiResponse } from '../api';
import type { DeleteMyPageProfileResult } from '../../types/mypage';

export async function deleteMyPageProfile(
  profileId: number,
): Promise<DeleteMyPageProfileResult> {
  const response = await api.delete<ApiResponse<DeleteMyPageProfileResult>>(
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
