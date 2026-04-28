export type ScreenName =
  | 'Home'
  | 'Collection'
  | 'Report'
  | 'Profile'
  | 'Login'
  | 'ProfileSelect'
  | 'ProfileOnboarding'
  | 'Settings';

export type TabItem = {
  key: ScreenName;
  label: string;
};
