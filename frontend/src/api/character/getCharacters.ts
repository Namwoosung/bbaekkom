import { api, type ApiResponse } from '../api';
import type {
  CharacterPage,
  GetCharactersParams,
} from '../../types/character';

export async function getCharacters({
  profileId,
  page = 0,
  size = 30,
}: GetCharactersParams): Promise<CharacterPage> {
  const response = await api.get<ApiResponse<CharacterPage>>(
    `/profiles/${profileId}/characters`,
    {
      params: { page, size },
    },
  );

  return response.data.data;
}
