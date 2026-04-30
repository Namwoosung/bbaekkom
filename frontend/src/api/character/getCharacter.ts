import { api, type ApiResponse } from '../api';
import type {
  CharacterDetail,
  GetCharacterDetailParams,
} from '../../types/character';

export async function getCharacter({
  profileId,
  characterId,
}: GetCharacterDetailParams): Promise<CharacterDetail> {
  const response = await api.get<ApiResponse<CharacterDetail>>(
    `/profiles/${profileId}/characters/${characterId}`,
  );

  return response.data.data;
}
