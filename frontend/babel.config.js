module.exports = {
  presets: ['module:@react-native/babel-preset', 'nativewind/babel'],
  plugins: [
    [
      'dotenv-import',
      {
        allowUndefined: true,
        allowlist: ['API_BASE_URL'],
        moduleName: '@env',
        path: '.env',
      },
    ],
    'react-native-worklets/plugin',
  ],
};
