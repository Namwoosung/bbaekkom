import { tokenRefreshClient, type ApiResponse } from '../api';
import type { SocialLoginData } from './socialLogin';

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
  const json = response.data;

  if (json.status !== 200) {
    throw new Error(json.message || 'Failed to refresh token');
  }

  return json.data;
}
