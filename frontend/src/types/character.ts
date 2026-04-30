export type CharacterSummary = {
  characterId: number;
  characterName: string;
  characterImageUrl: string | null;
};

export type CharacterDetail = CharacterSummary & {
  personalityId: number;
  objectName: string | null;
  lastChatAt: string | null;
  lastTimerMinutes: number | null;
  createdAt: string;
  updatedAt: string;
};

export type CharacterPage = {
  content: CharacterSummary[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
};

export type GetCharactersParams = {
  profileId: number;
  page?: number;
  size?: number;
};

export type GetCharacterDetailParams = {
  profileId: number;
  characterId: number;
};

export type DeleteCharacterParams = GetCharacterDetailParams;

export type DeleteCharacterResult = null;
