export type ProfileGender = 'MALE' | 'FEMALE' | null;

export type ProfileSummary = {
  profileId: number;
  name: string;
  birthDate: string;
  gender: ProfileGender;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProfileDetail = ProfileSummary;

export type SelectProfileResult = {
  profileId: number;
  lastSelectedAt: string;
};

export type CreateProfilePayload = {
  name: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
};

export type CreateProfileResult = {
  profileId: number;
  name: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
  createdAt: string;
};

export type UpdateProfilePayload = Partial<CreateProfilePayload>;

export type UpdateProfileResult = ProfileDetail;

export type DeleteProfileResult = null;

export type NotificationSettingsData = {
  isPushEnabled: boolean;
};

export type TogglePushNotificationData = NotificationSettingsData;

export type UserInfoData = {
  email: string;
  provider: string;
  isPushEnabled: boolean;
  hasPin: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SelectedProfileState = {
  selectedProfileId: number | null;
  setSelectedProfileId: (profileId: number) => void;
  clearSelectedProfileId: () => void;
};
