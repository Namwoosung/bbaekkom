export type ProfileGender = 'MALE' | 'FEMALE' | null;

export type ProfileSummary = {
  profileId: string;
  name: string;
  birthDate: string;
  gender: ProfileGender;
  developmentLevel: number | null;
  lastSelectedAt: string | null;
};

export type SelectProfileResult = {
  profileId: string;
  lastSelectedAt: string;
};

export type CreateProfilePayload = {
  name: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
};

export type CreateProfileResult = {
  profileId: string;
  name: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | null;
  developmentLevel: number | null;
  createdAt: string;
};

