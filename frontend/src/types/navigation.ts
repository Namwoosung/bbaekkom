export type ScreenName =
  | 'Home'
  | 'Collection'
  | 'Report'
  | 'Profile'
  | 'Login'
  | 'ProfileSelect'
  | 'ProfileOnboarding'
  | 'Settings'
  | 'Conversation'
  | 'ObjectPhotoConfirm';

export type TabItem = {
  key: ScreenName;
  label: string;
};
