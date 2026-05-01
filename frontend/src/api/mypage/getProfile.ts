import { api, type ApiResponse } from '../api';
import type { MyPageProfileDetail } from '../../types/mypage';

export async function getMyPageProfile(
  profileId: number,
): Promise<MyPageProfileDetail> {
  const response = await api.get<ApiResponse<MyPageProfileDetail>>(
    `/profiles/${profileId}`,
  );

  return response.data.data;
}
