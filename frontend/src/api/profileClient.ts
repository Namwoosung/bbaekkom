import type {
  CreateProfilePayload,
  CreateProfileResult,
  ProfileSummary,
  SelectProfileResult,
} from '../types/profile';

type ProfileClient = {
  getProfiles: () => Promise<ProfileSummary[]>;
  selectProfile: (profileId: number) => Promise<SelectProfileResult>;
  createProfile: (
    payload: CreateProfilePayload,
  ) => Promise<CreateProfileResult>;
  deleteProfile: (profileId: number) => Promise<void>;
};

const MOCK_PROFILES: ProfileSummary[] = [
  {
    profileId: 52,
    name: '김민준',
    birthDate: '2022-03-15',
    gender: 'MALE',
    developmentLevel: 3,
    lastSelectedAt: '2026-04-25T18:30:00',
  },
  {
    profileId: 53,
    name: '김서연',
    birthDate: '2020-07-22',
    gender: 'FEMALE',
    developmentLevel: 5,
    lastSelectedAt: null,
  },
];

const profileClient: ProfileClient = {
  async getProfiles() {
    // TODO: API 명세 구현 완료 시 아래 mock 반환을 실제 API 호출로 교체
    // GET /api/v1/profiles
    // Authorization: Bearer {accessToken}
    return Promise.resolve([...MOCK_PROFILES]);
  },
  async selectProfile(profileId: number) {
    // TODO: 인증/인가 로직이 연결되면 accessToken 주입 후 호출
    // POST /api/v1/profiles/{profileId}/select
    // Authorization: Bearer {accessToken}
    return Promise.resolve({
      profileId,
      lastSelectedAt: new Date().toISOString(),
    });
  },
  async createProfile(payload: CreateProfilePayload) {
    // TODO: API 명세 구현 완료 시 실제 API 호출로 교체
    // POST /api/v1/profiles
    // Authorization: Bearer {accessToken}
    // Content-Type: application/json
    const createdAt = new Date().toISOString();
    const nextId =
      MOCK_PROFILES.reduce(
        (maxId, profile) => Math.max(maxId, profile.profileId),
        0,
      ) + 1;

    const newProfile: ProfileSummary = {
      profileId: nextId,
      name: payload.name,
      birthDate: payload.birthDate,
      gender: payload.gender,
      developmentLevel: payload.developmentLevel,
      lastSelectedAt: null,
    };

    MOCK_PROFILES.push(newProfile);

    return Promise.resolve({
      profileId: nextId,
      name: payload.name,
      birthDate: payload.birthDate,
      gender: payload.gender,
      developmentLevel: payload.developmentLevel,
      createdAt,
    });
  },
  async deleteProfile(profileId: number) {
    // TODO: API 명세 구현 완료 시 실제 API 호출로 교체
    // DELETE /api/v1/profiles/{profileId}
    // Authorization: Bearer {accessToken}
    const index = MOCK_PROFILES.findIndex((p) => p.profileId === profileId);
    if (index > -1) {
      MOCK_PROFILES.splice(index, 1);
    }
    return Promise.resolve();
  },
};

export default profileClient;
