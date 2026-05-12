import { Text, View } from 'react-native';

import type {
  CharacterDetail,
  HiddenPrompt,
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
  editingPrompt,
  hiddenPromptLimit,
  hiddenPromptMaxLength,
  isCharactersError,
  isCharactersLoading,
  isDetailLoading,
  isHiddenPromptActionPending,
  isHiddenPromptEditorVisible,
  isHiddenPromptSaving,
  isProfileError,
  isProfileLoading,
  isParentMode,
  isStartingConversation,
  onBackToPlaza,
  onBackToCharacterPress,
  onCancelPromptEdit,
  onChangePromptDraft,
  onCharacterPress,
  onDeletePrompt,
  onDeleteCharacterPress,
  onEditPrompt,
  onNewPromptPress,
  onParentModePress,
  onSavePrompt,
  onStartConversationPress,
  onTimerPress,
  profileName,
  promptActionErrorMessage,
  promptDraft,
  promptErrorMessage,
  prompts,
  promptsError,
  promptsLoading,
  selectedCharacter,
  selectedCharacterId,
  selectedProfileId,
  timerMinutes,
}: {
  characters: CharacterSummary[];
  editingPrompt: HiddenPrompt | null;
  hiddenPromptLimit: number;
  hiddenPromptMaxLength: number;
  isCharactersError: boolean;
  isCharactersLoading: boolean;
  isDetailLoading: boolean;
  isHiddenPromptActionPending: boolean;
  isHiddenPromptEditorVisible: boolean;
  isHiddenPromptSaving: boolean;
  isProfileError: boolean;
  isProfileLoading: boolean;
  isParentMode: boolean;
  isStartingConversation: boolean;
  onBackToPlaza: () => void;
  onBackToCharacterPress: () => void;
  onCancelPromptEdit: () => void;
  onChangePromptDraft: (draft: string) => void;
  onCharacterPress: (
    character: CharacterSummary,
    minutes?: number | null,
  ) => void;
  onDeletePrompt: (promptId: number) => void;
  onDeleteCharacterPress: () => void;
  onEditPrompt: (prompt: HiddenPrompt) => void;
  onNewPromptPress: () => void;
  onParentModePress: () => void;
  onSavePrompt: () => void;
  onStartConversationPress: () => void;
  onTimerPress: () => void;
  profileName: string;
  promptActionErrorMessage: string;
  promptDraft: string;
  promptErrorMessage: string;
  prompts: HiddenPrompt[];
  promptsError: boolean;
  promptsLoading: boolean;
  selectedCharacter?: CharacterDetail | CharacterSummary;
  selectedCharacterId: number | null;
  selectedProfileId: number | null;
  timerMinutes: number;
}) {
  const hasCharacters = characters.length > 0;

  return (
    <View className="flex-1 bg-background-base px-5 pb-2 pt-12">
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="font-cafe text-xl text-black" numberOfLines={1}>
            {profileName}의 친구들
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
          <View className="flex-1 justify-between pt-8">
            <CharacterInventoryDetailPanel
              character={selectedCharacter ?? characters[0]}
              editingPrompt={editingPrompt}
              hiddenPromptLimit={hiddenPromptLimit}
              hiddenPromptMaxLength={hiddenPromptMaxLength}
              isParentMode={isParentMode}
              isLoading={isDetailLoading}
              isHiddenPromptActionPending={isHiddenPromptActionPending}
              isHiddenPromptEditorVisible={isHiddenPromptEditorVisible}
              isHiddenPromptSaving={isHiddenPromptSaving}
              isStartingConversation={isStartingConversation}
              onBackToCharacterPress={onBackToCharacterPress}
              onCancelPromptEdit={onCancelPromptEdit}
              onChangePromptDraft={onChangePromptDraft}
              onDeleteCharacterPress={onDeleteCharacterPress}
              onDeletePrompt={onDeletePrompt}
              onEditPrompt={onEditPrompt}
              onNewPromptPress={onNewPromptPress}
              onParentModePress={onParentModePress}
              onSavePrompt={onSavePrompt}
              onStartConversationPress={onStartConversationPress}
              onTimerPress={onTimerPress}
              promptActionErrorMessage={promptActionErrorMessage}
              promptDraft={promptDraft}
              promptErrorMessage={promptErrorMessage}
              prompts={prompts}
              promptsError={promptsError}
              promptsLoading={promptsLoading}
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
