module.exports = {
  presets: ['module:@react-native/babel-preset', 'nativewind/babel'],
  plugins: [
    [
      'dotenv-import',
      {
        allowUndefined: true,
        allowlist: [
          'API_BASE_URL',
          'GOOGLE_WEB_CLIENT_ID',
          'KAKAO_NATIVE_APP_KEY',
        ],
        moduleName: '@env',
        path: '.env',
      },
    ],
    'react-native-worklets/plugin',
  ],
};
