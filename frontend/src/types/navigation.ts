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
  | 'ObjectInAppCamera'
  | 'ObjectPhotoConfirm'
  | 'WeeklyReportDetail'
  | 'ChatReportDetail'
  | 'ChatDetail';

export type TabItem = {
  key: ScreenName;
  label: string;
};
