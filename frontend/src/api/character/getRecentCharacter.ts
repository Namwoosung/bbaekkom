import { api, type ApiResponse } from '../api';
import type { CharacterDetail } from '../../types/character';

export async function getRecentCharacter(
  profileId: number,
): Promise<CharacterDetail> {
  const response = await api.get<ApiResponse<CharacterDetail>>(
    `/profiles/${profileId}/characters/recent`,
  );

  return response.data.data;
}
