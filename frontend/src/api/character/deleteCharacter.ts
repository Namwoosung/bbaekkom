import { api, type ApiResponse } from '../api';
import type {
  DeleteCharacterParams,
  DeleteCharacterResult,
} from '../../types/character';

export async function deleteCharacter({
  profileId,
  characterId,
}: DeleteCharacterParams): Promise<DeleteCharacterResult> {
  const response = await api.delete<ApiResponse<DeleteCharacterResult>>(
    `/profiles/${profileId}/characters/${characterId}`,
  );

  return response.data.data;
}
