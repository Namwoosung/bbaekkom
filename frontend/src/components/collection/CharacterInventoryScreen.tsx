import { Pressable, ScrollView, Text, View } from 'react-native';

import type { CharacterSummary } from '../../types/character';
import { getCharacterMinutes, getPastelCardClassName } from '../../utils/collection/characterDisplay';
import CharacterCard from './CharacterCard';
import CharacterLoadingState from './CharacterLoadingState';
import CharacterStateCard from './CharacterStateCard';
import EmptyCharacterState from './EmptyCharacterState';

function CharacterInventoryScreen({
  characters,
  friendCount,
  isCharactersError,
  isCharactersLoading,
  isProfileError,
  isProfileLoading,
  onBackToPlaza,
  onCharacterPress,
  profileName,
  selectedProfileId,
}: {
  characters: CharacterSummary[];
  friendCount: number;
  isCharactersError: boolean;
  isCharactersLoading: boolean;
  isProfileError: boolean;
  isProfileLoading: boolean;
  onBackToPlaza: () => void;
  onCharacterPress: (character: CharacterSummary, minutes?: number | null) => void;
  profileName: string;
  selectedProfileId: number | null;
}) {
  return (
    <View className="flex-1 bg-background-base px-6 pt-12">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          className="rounded-full bg-white px-4 py-2 shadow-sm"
          onPress={onBackToPlaza}
        >
          <Text className="font-extrabold text-sm text-black/70">
            광장으로
          </Text>
        </Pressable>
        <View className="rounded-full bg-white px-4 py-2 shadow-sm">
          <Text className="font-extrabold text-sm text-black">
            {friendCount}명
          </Text>
        </View>
      </View>

      <Text className="mt-6 text-center font-extrabold text-3xl text-black">
        캐릭터 도감
      </Text>

      <ScrollView
        className="mt-6 flex-1"
        contentContainerClassName="pb-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-4 mt-1 flex-row items-end justify-between px-1">
          <View>
            <Text className="font-extrabold text-xl text-black">
              {profileName}의 사물 친구들
            </Text>
            <Text className="mt-1 font-bold text-sm text-black/45">
              같이 놀 친구를 골라보세요.
            </Text>
          </View>
        </View>

        {isProfileLoading ? (
          <CharacterStateCard
            description="선택된 아이 프로필을 확인하고 있어요."
            title="프로필 정보를 불러오는 중이에요"
          />
        ) : isProfileError ? (
          <CharacterStateCard
            description="잠시 후 다시 시도해주세요."
            title="프로필을 불러오지 못했어요."
            tone="error"
          />
        ) : !selectedProfileId ? (
          <CharacterStateCard
            description="아이 프로필을 먼저 선택한 뒤 사물 친구들을 확인해 주세요."
            title="선택된 프로필이 없어요."
            tone="error"
          />
        ) : isCharactersError ? (
          <CharacterStateCard
            description="잠시 후 다시 시도해주세요."
            title="캐릭터를 불러오지 못했어요."
            tone="error"
          />
        ) : isCharactersLoading ? (
          <CharacterLoadingState />
        ) : characters.length > 0 ? (
          <View className="flex-row flex-wrap justify-between gap-y-5">
            {characters.map((character, index) => (
              <CharacterCard
                key={character.characterId}
                cardClassName={getPastelCardClassName(index)}
                character={character}
                onPress={() =>
                  onCharacterPress(character, getCharacterMinutes(character))
                }
              />
            ))}
          </View>
        ) : (
          <EmptyCharacterState />
        )}
      </ScrollView>
    </View>
  );
}

export default CharacterInventoryScreen;
