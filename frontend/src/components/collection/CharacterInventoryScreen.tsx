import { useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import type {
  CharacterDetail,
  CharacterSummary,
} from '../../types/character';
import CharacterInventoryDetailPanel from './CharacterInventoryDetailPanel';
import CharacterInventoryRail from './CharacterInventoryRail';
import CharacterLoadingState from './CharacterLoadingState';
import CharacterStateCard from './CharacterStateCard';
import CollectionViewToggle from './CollectionViewToggle';
import EmptyCharacterState from './EmptyCharacterState';

function CharacterInventoryScreen({
  characters,
  friendCount,
  isCharactersError,
  isCharactersLoading,
  isDetailLoading,
  isProfileError,
  isProfileLoading,
  isStartingConversation,
  onBackToPlaza,
  onCharacterPress,
  onDeleteCharacterPress,
  onStartConversationPress,
  onTimerPress,
  profileName,
  selectedCharacter,
  selectedCharacterId,
  selectedProfileId,
  timerMinutes,
}: {
  characters: CharacterSummary[];
  friendCount: number;
  isCharactersError: boolean;
  isCharactersLoading: boolean;
  isDetailLoading: boolean;
  isProfileError: boolean;
  isProfileLoading: boolean;
  isStartingConversation: boolean;
  onBackToPlaza: () => void;
  onCharacterPress: (character: CharacterSummary, minutes?: number | null) => void;
  onDeleteCharacterPress: () => void;
  onStartConversationPress: () => void;
  onTimerPress: () => void;
  profileName: string;
  selectedCharacter?: CharacterDetail | CharacterSummary;
  selectedCharacterId: number | null;
  selectedProfileId: number | null;
  timerMinutes: number;
}) {
  const { height } = useWindowDimensions();
  const [isParentMode, setIsParentMode] = useState(false);
  const detailPanelHeight = Math.max(300, Math.min(404, height - 326));

  useEffect(() => {
    setIsParentMode(false);
  }, [selectedCharacterId]);

  const hasCharacters = characters.length > 0;

  return (
    <View className="flex-1 bg-background-base px-5 pb-4 pt-12">
      <View className="flex-row items-center justify-between">
        <View className="rounded-full bg-white px-4 py-2 shadow-sm">
          <Text className="font-cafe text-sm text-black">
            {friendCount}명
          </Text>
        </View>
        <CollectionViewToggle
          activeView="inventory"
          onInventoryPress={() => {}}
          onPlazaPress={onBackToPlaza}
        />
      </View>

      <View className="mt-3 flex-1">
        {isProfileLoading ? (
          <CharacterStateCard
            description="아이 프로필을 확인하고 있어요."
            title="프로필 정보를 불러오는 중이에요"
          />
        ) : isProfileError ? (
          <CharacterStateCard
            description="잠시 뒤 다시 시도해 주세요."
            title="프로필을 불러오지 못했어요."
            tone="error"
          />
        ) : !selectedProfileId ? (
          <CharacterStateCard
            description="아이 프로필을 먼저 선택하면 친구들을 확인할 수 있어요."
            title="선택된 프로필이 없어요."
            tone="error"
          />
        ) : isCharactersError ? (
          <CharacterStateCard
            description="잠시 뒤 다시 시도해 주세요."
            title="캐릭터를 불러오지 못했어요."
            tone="error"
          />
        ) : isCharactersLoading ? (
          <CharacterLoadingState />
        ) : hasCharacters ? (
          <View className="flex-1">
            <View className="mb-2">
              <Text className="font-cafe text-xl text-black">
                {profileName}의 친구들
              </Text>
              <Text className="mt-0.5 font-cafeAir text-sm text-black/55">
                아래 카드에서 보고 싶은 친구를 골라보세요.
              </Text>
            </View>

            <CharacterInventoryDetailPanel
              character={selectedCharacter ?? characters[0]}
              height={detailPanelHeight}
              isParentMode={isParentMode}
              isLoading={isDetailLoading}
              isStartingConversation={isStartingConversation}
              onBackToCharacterPress={() => setIsParentMode(false)}
              onDeleteCharacterPress={onDeleteCharacterPress}
              onParentModePress={() => setIsParentMode(true)}
              onStartConversationPress={onStartConversationPress}
              onTimerPress={onTimerPress}
              timerMinutes={timerMinutes}
            />

            <CharacterInventoryRail
              characters={characters}
              onCharacterPress={onCharacterPress}
              selectedCharacterId={selectedCharacterId}
            />
          </View>
        ) : (
          <EmptyCharacterState />
        )}
      </View>
    </View>
  );
}

export default CharacterInventoryScreen;
