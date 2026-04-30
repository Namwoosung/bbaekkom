export type ProfileGender = 'MALE' | 'FEMALE' | null;

export type ProfileSummary = {
  profileId: number;
  name: string;
  birthDate: string;
  gender: ProfileGender;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
};

export type ProfileDetail = ProfileSummary & {
  createdAt: string;
  updatedAt: string;
};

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

<<<<<<< HEAD
export type UpdateProfilePayload = Partial<CreateProfilePayload>;

export type UpdateProfileResult = {
  profileId: number;
  name: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
  updatedAt: string;
};

export type DeleteProfileResult = null;
=======
export type NotificationSettingsData = {
  isPushEnabled: boolean;
};

export type ProfileInfo = {
  profileId: number;
  name: string;
  birthDate: string;
  gender: ProfileGender;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UserInfoData = {
  email: string;
  provider: string;
  isPushEnabled: boolean;
  hasPin: boolean;
};

export type TogglePushNotificationData = {
  isPushEnabled: boolean;
};
>>>>>>> develop
