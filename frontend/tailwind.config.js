/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        light: ['NanumSquareRoundOTFL'],
        regular: ['NanumSquareRoundOTFR'],
        bold: ['NanumSquareRoundOTFB'],
        extrabold: ['NanumSquareRoundOTFEB'],
      },
      colors: {
        // 🎨 Background 계열
        background: {
          base: '#FFFBEF', // 기본 배경
          warm: '#CBF2FF', // 살짝 색 들어간 배경
          yellow: '#FDF3C0', // 포인트 배경 1
          blue: '#CBF2FF', // 포인트 배경 2
        },

        // 🎯 포인트 컬러
        primary: '#FFDC13',
        secondary: '#FCBB04',

        // 🚦 상태 컬러
        info: '#00BFFF',
        error: '#FF5A5A',
        success: '#81DD30',

        // 👤 프로필 / 카테고리 색
        profile: {
          blue: '#66D4FF',
          yellow: '#FFD21E',
          pink: '#FF859F',
          green: '#A9E241',
        },
      },
    },
  },
  plugins: [],
};
