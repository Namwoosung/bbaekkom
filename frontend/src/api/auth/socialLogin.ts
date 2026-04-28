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
}

export async function socialLogin(
  request: SocialLoginRequest,
): Promise<SocialLoginData> {
  const response = await api.post<ApiResponse<SocialLoginData>>(
    '/auth/login',
    request,
  );
  const json = response.data;

  if (json.status !== 200 && json.status !== 201) {
    throw new Error(json.message || 'Failed to sign in');
  }

  return json.data;
}
