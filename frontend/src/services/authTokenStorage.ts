import * as Keychain from 'react-native-keychain';

const REFRESH_TOKEN_SERVICE = 'auth.refreshToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

export async function saveRefreshToken(refreshToken: string) {
  await Keychain.setGenericPassword(REFRESH_TOKEN_KEY, refreshToken, {
    service: REFRESH_TOKEN_SERVICE,
  });

  // TODO: accessToken storage policy will be handled after the auth flow is finalized.
}

export async function getRefreshToken() {
  const credentials = await Keychain.getGenericPassword({
    service: REFRESH_TOKEN_SERVICE,
  });

  if (!credentials) {
    return null;
  }

  return credentials.password;
}

export async function clearRefreshToken() {
  await Keychain.resetGenericPassword({
    service: REFRESH_TOKEN_SERVICE,
  });
}
