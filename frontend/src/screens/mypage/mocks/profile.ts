import type { ProfileInfo } from '../../../api/profile/getProfile';

export const DEFAULT_PROFILE_ID = 1;

export const MOCK_PROFILE: ProfileInfo = {
  profileId: DEFAULT_PROFILE_ID,
  name: '아이1',
  birthDate: '2024-02-04',
  gender: 'MALE',
  developmentLevel: 3,
  lastSelectedAt: '2026-04-25T18:30:00',
  createdAt: '2026-04-01T09:00:00',
  updatedAt: '2026-04-25T18:30:00',
};
