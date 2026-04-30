import { api, type ApiResponse } from '../api';

export type SocialLoginProvider = 'GOOGLE' | 'KAKAO';

export interface SocialLoginRequest {
  provider: SocialLoginProvider;
  providerToken: string;
}

export interface SocialLoginData {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer' | string;
  isNewUser: boolean;
  hasPin: boolean;
}

export async function socialLogin(
  request: SocialLoginRequest,
): Promise<SocialLoginData> {
  const response = await api.post<ApiResponse<SocialLoginData>>(
    '/auth/login',
    request,
  );
  return response.data.data;
}
