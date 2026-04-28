export type ScreenName =
  | 'Home'
  | 'Collection'
  | 'Report'
  | 'Profile'
  | 'Login'
  | 'ProfileSelect'
  | 'ProfileOnboarding'
  | 'Settings'
  | 'Conversation';

export type TabItem = {
  key: ScreenName;
  label: string;
};
