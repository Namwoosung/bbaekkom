import { api, type ApiResponse } from '../api';
import type {
  UpdateProfileRequest,
  UpdateMyPageProfileResult,
} from '../../types/mypage';

export const updateProfile = async (
  profileId: number,
  payload: UpdateProfileRequest,
): Promise<UpdateMyPageProfileResult> => {
  const response = await api.patch<ApiResponse<UpdateMyPageProfileResult>>(
    `/profiles/${profileId}`,
    payload,
  );

  return response.data.data;
};

export const updateMyPageProfile = updateProfile;
