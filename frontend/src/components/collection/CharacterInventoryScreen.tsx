import { Image, Pressable, ScrollView, Text, View } from 'react-native';

import LeftArrowIcon from '../../assets/icons/arrow/leftArrowIcon.svg';
import type { CharacterSummary } from '../../types/character';
import { getCharacterMinutes } from '../../utils/collection/characterDisplay';
import CharacterCard from './CharacterCard';
import CharacterLoadingState from './CharacterLoadingState';
import CharacterStateCard from './CharacterStateCard';
import EmptyCharacterState from './EmptyCharacterState';

const treeIcon = require('../../assets/icons/collection/treeIcon.png');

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
          accessibilityLabel="광장으로 돌아가기"
          accessibilityRole="button"
          className="h-12 flex-row items-center justify-center gap-1 rounded-full bg-white px-3 shadow-sm"
          hitSlop={8}
          onPress={onBackToPlaza}
        >
          <LeftArrowIcon height={28} width={28} />
          <Image
            className="h-7 w-7"
            resizeMode="contain"
            source={treeIcon}
          />
        </Pressable>
        <View className="rounded-full bg-white px-4 py-2 shadow-sm">
          <Text className="font-extrabold text-sm text-black">
            {friendCount}명
          </Text>
        </View>
      </View>

      <ScrollView
        className="mt-6 flex-1"
        contentContainerClassName="pb-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-4 mt-1 items-center px-1">
          <View className="items-center">
            <Text className="text-center font-extrabold text-2xl text-black">
              {profileName}의 사물 친구들
            </Text>
            <Text className="mt-2 text-center font-bold text-base text-black/45">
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
            {characters.map((character) => (
              <CharacterCard
                key={character.characterId}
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
