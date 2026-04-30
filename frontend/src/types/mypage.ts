import type {
  DeleteProfileResult,
  NotificationSettingsData,
  ProfileDetail,
  TogglePushNotificationData,
  UpdateProfilePayload,
  UpdateProfileResult,
} from './profile';

export type MyPageProfileDetail = ProfileDetail;

export type UpdateMyPageProfilePayload = UpdateProfilePayload;

export type UpdateMyPageProfileResult = UpdateProfileResult;

export type DeleteMyPageProfileResult = DeleteProfileResult;

export type MyPageNotificationSettingsData = NotificationSettingsData;

export type ToggleMyPagePushNotificationData = TogglePushNotificationData;

export type VerifyPinPayload = {
  pin: string;
};

export type UpdatePinPayload = {
  pin: string;
};

export type UpdatePinVariables = {
  currentPin: string;
  nextPin: string;
};

export type UpdateMyPageProfileVariables = {
  profileId: number;
  payload: UpdateMyPageProfilePayload;
};

export type WithdrawAccountResult = null;

export type LogoutResult = null;
