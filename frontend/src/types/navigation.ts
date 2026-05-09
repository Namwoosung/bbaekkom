export type ScreenName =
  | 'Home'
  | 'Collection'
  | 'Report'
  | 'Profile'
  | 'ProfileSettings'
  | 'Login'
  | 'ProfileSelect'
  | 'ProfileOnboarding'
  | 'Settings'
  | 'Conversation'
  | 'ObjectPhotoConfirm'
  | 'WeeklyReportDetail'
  | 'ChatReportDetail'
  | 'ChatDetail';

export type TabItem = {
  key: ScreenName;
  label: string;
};
