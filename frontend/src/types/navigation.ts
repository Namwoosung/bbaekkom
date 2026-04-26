export type ScreenName = 'Home' | 'Collection' | 'Report' | 'Profile' | 'Login' | 'ProfileSelect' | 'Settings';

export type TabItem = {
  key: ScreenName;
  label: string;
};
