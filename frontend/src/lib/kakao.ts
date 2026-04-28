import { KAKAO_NATIVE_APP_KEY } from '@env';
import { initializeKakaoSDK } from '@react-native-kakao/core';

let isConfigured = false;

export function initializeKakao() {
  if (isConfigured) {
    return;
  }

  if (!KAKAO_NATIVE_APP_KEY) {
    return;
  }

  initializeKakaoSDK(KAKAO_NATIVE_APP_KEY);
  isConfigured = true;
}
