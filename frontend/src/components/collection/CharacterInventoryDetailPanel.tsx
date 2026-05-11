import { useEffect } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type {
  CharacterDetail,
  HiddenPrompt,
  CharacterSummary,
} from '../../types/character';
import {
  formatDateLabel,
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
  hasCharacterName,
  isCharacterDetail,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';
import InlineHiddenPromptSection from './InlineHiddenPromptSection';

const settingsIcon = require('../../assets/images/webp/collection/settings.webp');

function CharacterInventoryDetailPanel({
  character,
  editingPrompt,
  hiddenPromptLimit,
  hiddenPromptMaxLength,
  isParentMode,
  isLoading,
  isHiddenPromptActionPending,
  isHiddenPromptEditorVisible,
  isHiddenPromptSaving,
  isStartingConversation,
  onBackToCharacterPress,
  onCancelPromptEdit,
  onChangePromptDraft,
  onDeleteCharacterPress,
  onDeletePrompt,
  onEditPrompt,
  onNewPromptPress,
  onParentModePress,
  onSavePrompt,
  onStartConversationPress,
  onTimerPress,
  promptActionErrorMessage,
  promptDraft,
  promptErrorMessage,
  prompts,
  promptsError,
  promptsLoading,
  timerMinutes,
}: {
  character: CharacterDetail | CharacterSummary;
  editingPrompt: HiddenPrompt | null;
  hiddenPromptLimit: number;
  hiddenPromptMaxLength: number;
  isParentMode: boolean;
  isLoading: boolean;
  isHiddenPromptActionPending: boolean;
  isHiddenPromptEditorVisible: boolean;
  isHiddenPromptSaving: boolean;
  isStartingConversation: boolean;
  onBackToCharacterPress: () => void;
  onCancelPromptEdit: () => void;
  onChangePromptDraft: (draft: string) => void;
  onDeleteCharacterPress: () => void;
  onDeletePrompt: (promptId: number) => void;
  onEditPrompt: (prompt: HiddenPrompt) => void;
  onNewPromptPress: () => void;
  onParentModePress: () => void;
  onSavePrompt: () => void;
  onStartConversationPress: () => void;
  onTimerPress: () => void;
  promptActionErrorMessage: string;
  promptDraft: string;
  promptErrorMessage: string;
  prompts: HiddenPrompt[];
  promptsError: boolean;
  promptsLoading: boolean;
  timerMinutes: number;
}) {
  const detail = isCharacterDetail(character) ? character : undefined;
  const canStartConversation = hasCharacterName(character) && !isLoading;

  return (
    <View className="h-[430px] rounded-3xl bg-white px-5 py-3 shadow-sm">
      <View className="flex-row items-center justify-between">
        {isParentMode ? (
          <View className="min-w-0 flex-1 flex-row items-center pr-3">
            <View className="mr-2 h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-background-base">
              <CharacterArtwork
                imageUrl={getCharacterDisplayImageUrl(character)}
                sizeClassName="h-8 w-8"
              />
            </View>
            <Text
              className="min-w-0 flex-1 font-cafe text-xl text-black"
              numberOfLines={1}
            >
              {getCharacterDisplayName(character)}
            </Text>
          </View>
        ) : (
          <View />
        )}
        {!isParentMode ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="설정"
            className="h-10 w-10 items-center justify-center rounded-full bg-profile-yellow/70"
            onPress={onParentModePress}
          >
            <Image
              className="h-5 w-5"
              resizeMode="contain"
              source={settingsIcon}
            />
          </Pressable>
        ) : null}
      </View>

      {isParentMode ? (
        <ParentModePanel
          character={character}
          editingPrompt={editingPrompt}
          hiddenPromptLimit={hiddenPromptLimit}
          hiddenPromptMaxLength={hiddenPromptMaxLength}
          isHiddenPromptActionPending={isHiddenPromptActionPending}
          isHiddenPromptEditorVisible={isHiddenPromptEditorVisible}
          isHiddenPromptSaving={isHiddenPromptSaving}
          onCancelPromptEdit={onCancelPromptEdit}
          onChangePromptDraft={onChangePromptDraft}
          onDeleteCharacterPress={onDeleteCharacterPress}
          onDeletePrompt={onDeletePrompt}
          onEditPrompt={onEditPrompt}
          onNewPromptPress={onNewPromptPress}
          onSavePrompt={onSavePrompt}
          promptActionErrorMessage={promptActionErrorMessage}
          promptDraft={promptDraft}
          promptErrorMessage={promptErrorMessage}
          prompts={prompts}
          promptsError={promptsError}
          promptsLoading={promptsLoading}
          onBackToCharacterPress={onBackToCharacterPress}
        />
      ) : (
        <CharacterModePanel
          canStartConversation={canStartConversation}
          character={character}
          detail={detail}
          isLoading={isLoading}
          isStartingConversation={isStartingConversation}
          onStartConversationPress={onStartConversationPress}
          onTimerPress={onTimerPress}
          timerMinutes={timerMinutes}
        />
      )}
    </View>
  );
}

function CharacterModePanel({
  canStartConversation,
  character,
  detail,
  isLoading,
  isStartingConversation,
  onStartConversationPress,
  onTimerPress,
  timerMinutes,
}: {
  canStartConversation: boolean;
  character: CharacterDetail | CharacterSummary;
  detail?: CharacterDetail;
  isLoading: boolean;
  isStartingConversation: boolean;
  onStartConversationPress: () => void;
  onTimerPress: () => void;
  timerMinutes: number;
}) {
  const idleY = useSharedValue(0);
  const idleRotate = useSharedValue(0);

  useEffect(() => {
    idleY.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 950, easing: Easing.inOut(Easing.quad) }),
        withTiming(2, { duration: 1150, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    idleRotate.value = withRepeat(
      withSequence(
        withTiming(-2, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
        withTiming(2, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [idleRotate, idleY]);

  const idleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: idleY.value },
      { rotate: `${idleRotate.value}deg` },
    ],
  }));

  return (
    <View className="flex-1 justify-between">
      <View className="items-center justify-center pt-5">
        <Animated.View
          className="items-center justify-center"
          style={idleStyle}
        >
          <CharacterArtwork
            imageUrl={getCharacterDisplayImageUrl(character)}
            sizeClassName="h-52 w-52"
          />
        </Animated.View>
      </View>

      <Text
        className="-mt-5 text-center font-cafe text-3xl text-black"
        numberOfLines={1}
      >
        {isLoading ? '불러오는 중' : getCharacterDisplayName(character)}
      </Text>

      <View className="items-center gap-2">
        <View className="w-9/12 flex-row gap-2">
          <InfoPill
            label="태어난 물건"
            value={detail?.objectName ?? '준비 중'}
          />
          <InfoPill
            label="처음 만난 날"
            value={formatDateLabel(detail?.createdAt)}
          />
        </View>

        <View className="w-9/12 flex-row items-center rounded-2xl bg-secondary px-4 py-3 shadow-sm">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{
              disabled: isStartingConversation || !canStartConversation,
            }}
            className="flex-1 flex-row items-center justify-center gap-2"
            disabled={isStartingConversation || !canStartConversation}
            onPress={onStartConversationPress}
          >
            <Text className="font-cafe text-base text-black">
              같이 대화하기
            </Text>
            <Pressable
              accessibilityRole="button"
              className="rounded-full bg-background-base px-2.5 py-1"
              onPress={onTimerPress}
            >
              <Text className="font-cafe text-xs text-black">
                {timerMinutes}분
              </Text>
            </Pressable>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ParentModePanel({
  character,
  editingPrompt,
  hiddenPromptLimit,
  hiddenPromptMaxLength,
  isHiddenPromptActionPending,
  isHiddenPromptEditorVisible,
  isHiddenPromptSaving,
  onCancelPromptEdit,
  onChangePromptDraft,
  onDeleteCharacterPress,
  onDeletePrompt,
  onEditPrompt,
  onNewPromptPress,
  onSavePrompt,
  promptActionErrorMessage,
  promptDraft,
  promptErrorMessage,
  prompts,
  promptsError,
  promptsLoading,
  onBackToCharacterPress,
}: {
  character: CharacterDetail | CharacterSummary;
  editingPrompt: HiddenPrompt | null;
  hiddenPromptLimit: number;
  hiddenPromptMaxLength: number;
  isHiddenPromptActionPending: boolean;
  isHiddenPromptEditorVisible: boolean;
  isHiddenPromptSaving: boolean;
  onCancelPromptEdit: () => void;
  onChangePromptDraft: (draft: string) => void;
  onDeleteCharacterPress: () => void;
  onDeletePrompt: (promptId: number) => void;
  onEditPrompt: (prompt: HiddenPrompt) => void;
  onNewPromptPress: () => void;
  onSavePrompt: () => void;
  promptActionErrorMessage: string;
  promptDraft: string;
  promptErrorMessage: string;
  prompts: HiddenPrompt[];
  promptsError: boolean;
  promptsLoading: boolean;
  onBackToCharacterPress: () => void;
}) {
  return (
    <View className="mt-4 flex-1">
      <View className="mb-3 flex-row justify-end gap-2">
        <Pressable
          accessibilityRole="button"
          className="rounded-full bg-error/10 px-3 py-2"
          onPress={onDeleteCharacterPress}
        >
          <Text className="font-cafe text-xs text-error">캐릭터 삭제</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          className="rounded-full bg-profile-yellow/70 px-4 py-2"
          onPress={onBackToCharacterPress}
        >
          <Text className="font-cafe text-xs text-black/70">캐릭터 보기</Text>
        </Pressable>
      </View>
      <InlineHiddenPromptSection
        canAddPrompt={prompts.length < hiddenPromptLimit}
        editingPrompt={editingPrompt}
        errorMessage={promptActionErrorMessage}
        hiddenPromptLimit={hiddenPromptLimit}
        hiddenPromptMaxLength={hiddenPromptMaxLength}
        isActionPending={isHiddenPromptActionPending}
        isEditorVisible={isHiddenPromptEditorVisible}
        isLoading={promptsLoading}
        isSaving={isHiddenPromptSaving}
        onCancelEdit={onCancelPromptEdit}
        onChangeDraft={onChangePromptDraft}
        onDeletePrompt={onDeletePrompt}
        onEditPrompt={onEditPrompt}
        onNewPromptPress={onNewPromptPress}
        onSavePrompt={onSavePrompt}
        promptDraft={promptDraft}
        promptErrorMessage={promptErrorMessage}
        prompts={prompts}
        promptsError={promptsError}
      />
    </View>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 rounded-2xl bg-background-base px-3 py-3">
      <Text className="text-center font-cafeAir text-[11px] text-black/45">
        {label}
      </Text>
      <Text
        className="mt-1 text-center font-cafe text-sm text-black"
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

export default CharacterInventoryDetailPanel;
