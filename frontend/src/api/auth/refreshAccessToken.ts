import { type ApiResponse } from '../api';
import type { SocialLoginData } from './socialLogin';
import { tokenRefreshClient } from './tokenRefreshClient';

export interface RefreshAccessTokenRequest {
  refreshToken: string;
}

export async function refreshAccessToken(
  request: RefreshAccessTokenRequest,
): Promise<SocialLoginData> {
  const response = await tokenRefreshClient.post<ApiResponse<SocialLoginData>>(
    '/auth/token/refresh',
    request,
  );
  return response.data.data;
}
