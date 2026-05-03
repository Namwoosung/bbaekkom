import { api, type ApiResponse } from '../api';
import type {
  UpdateCharacterNameRequest,
  UpdateCharacterNameResult,
} from '../../types/character';

export async function updateCharacterName({
  characterId,
  characterName,
  profileId,
}: {
  characterId: number;
  characterName: string;
  profileId: number;
}): Promise<UpdateCharacterNameResult> {
  const response = await api.patch<ApiResponse<UpdateCharacterNameResult>>(
    `/profiles/${profileId}/characters/${characterId}/name`,
    { characterName } satisfies UpdateCharacterNameRequest,
  );

  return response.data.data;
}
