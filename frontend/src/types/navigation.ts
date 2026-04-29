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
  | 'ObjectPhotoConfirm'
  | 'WeeklyReportDetail'
  | 'ChatReportDetail';

export type TabItem = {
  key: ScreenName;
  label: string;
};
