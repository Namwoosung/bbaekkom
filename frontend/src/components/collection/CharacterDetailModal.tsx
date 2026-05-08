import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import type {
  CharacterDetail,
  CharacterSummary,
  HiddenPrompt,
} from '../../types/character';
import {
  formatDateLabel,
  getCharacterDescription,
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
  getCharacterSettingsDescription,
  isCharacterDetail,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';
import HiddenPromptSection from './HiddenPromptSection';

function CharacterDetailModal({
  cardClassName,
  character,
  editingPrompt,
  hiddenPromptLimit,
  hiddenPromptMaxLength,
  isSettingsVisible,
  isLoading,
  isStartingConversation,
  isPromptEditorVisible,
  isPromptSaving,
  onCancelPromptEdit,
  onChangePromptDraft,
  onCharacterFacePress,
  onDeletePrompt,
  onDeleteCharacterPress,
  onEditPrompt,
  onNewPromptPress,
  onSettingsPress,
  onStartConversationPress,
  timerMinutes,
  onClose,
  onTimerPress,
  promptActionErrorMessage,
  promptDraft,
  promptErrorMessage,
  promptsActionPending,
  prompts,
  promptsError,
  promptsLoading,
  onSavePrompt,
}: {
  cardClassName: string;
  character?: CharacterDetail | CharacterSummary;
  editingPrompt: HiddenPrompt | null;
  hiddenPromptLimit: number;
  hiddenPromptMaxLength: number;
  isSettingsVisible: boolean;
  isLoading: boolean;
  isStartingConversation: boolean;
  isPromptEditorVisible: boolean;
  isPromptSaving: boolean;
  onCancelPromptEdit: () => void;
  onChangePromptDraft: (draft: string) => void;
  onCharacterFacePress: () => void;
  onDeletePrompt: (promptId: number) => void;
  onDeleteCharacterPress: () => void;
  onEditPrompt: (prompt: HiddenPrompt) => void;
  onNewPromptPress: () => void;
  onSettingsPress: () => void;
  onStartConversationPress: () => void;
  timerMinutes: number;
  onClose: () => void;
  onTimerPress: () => void;
  promptActionErrorMessage: string;
  promptDraft: string;
  promptErrorMessage: string;
  promptsActionPending: boolean;
  prompts: HiddenPrompt[];
  promptsError: boolean;
  promptsLoading: boolean;
  onSavePrompt: () => void;
}) {
  const visible = Boolean(character);
  const detail = isCharacterDetail(character) ? character : undefined;
  const flipValue = useRef(new Animated.Value(0)).current;
  const [displaySettingsFace, setDisplaySettingsFace] =
    useState(isSettingsVisible);

  useEffect(() => {
    if (isSettingsVisible === displaySettingsFace) {
      return;
    }

    Animated.timing(flipValue, {
      duration: 120,
      toValue: 1,
      useNativeDriver: true,
    }).start(() => {
      setDisplaySettingsFace(isSettingsVisible);
      flipValue.setValue(-1);
      Animated.timing(flipValue, {
        duration: 120,
        toValue: 0,
        useNativeDriver: true,
      }).start();
    });
  }, [displaySettingsFace, flipValue, isSettingsVisible]);

  useEffect(() => {
    if (visible) {
      return;
    }

    setDisplaySettingsFace(false);
    flipValue.setValue(0);
  }, [flipValue, visible]);

  const flipStyle = {
    transform: [
      { perspective: 900 },
      {
        rotateY: flipValue.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: ['-90deg', '0deg', '90deg'],
        }),
      },
    ],
  };

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center bg-black/40 px-6">
        <Pressable className="absolute inset-0" onPress={onClose} />
        {character ? (
          <Animated.View
            className="h-[640px] max-h-[88%] rounded-3xl bg-white px-5 py-5 shadow-lg"
            style={flipStyle}
          >
            <ScrollView
              className="flex-1"
              contentContainerClassName="pb-2"
              showsVerticalScrollIndicator={false}
            >
              {displaySettingsFace ? (
                <View>
                  <View className="mb-5 flex-row items-center justify-between">
                    <Pressable
                      accessibilityRole="button"
                      className="h-9 w-9 items-center justify-center rounded-full bg-background-base"
                      onPress={onClose}
                    >
                      <Text className="font-extrabold text-xl text-black/50">
                        ×
                      </Text>
                    </Pressable>
                    <View className="flex-row gap-2">
                      <Pressable
                        accessibilityRole="button"
                        className="rounded-full bg-error/10 px-4 py-2"
                        onPress={onDeleteCharacterPress}
                      >
                        <Text className="font-extrabold text-xs text-error">
                          캐릭터 삭제
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        className="rounded-full bg-background-base px-4 py-2"
                        onPress={onCharacterFacePress}
                      >
                        <Text className="font-extrabold text-xs text-black/60">
                          캐릭터 화면
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View className="items-center">
                    <Text className="text-center font-extrabold text-2xl text-black">
                      부모 설정
                    </Text>
                    <Text className="mt-2 text-center font-bold text-sm leading-5 text-black/45">
                      {getCharacterSettingsDescription(character)}
                    </Text>
                  </View>

                  <HiddenPromptSection
                    canAddPrompt={prompts.length < hiddenPromptLimit}
                    editingPrompt={editingPrompt}
                    errorMessage={promptActionErrorMessage}
                    hiddenPromptLimit={hiddenPromptLimit}
                    hiddenPromptMaxLength={hiddenPromptMaxLength}
                    isActionPending={promptsActionPending}
                    isEditorVisible={isPromptEditorVisible}
                    isLoading={promptsLoading}
                    isSaving={isPromptSaving}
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
              ) : (
                <View>
                  <View className="mb-5 flex-row items-center justify-between">
                    <Pressable
                      accessibilityRole="button"
                      className="h-9 w-9 items-center justify-center rounded-full bg-background-base"
                      onPress={onClose}
                    >
                      <Text className="font-extrabold text-xl text-black/50">
                        ×
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      className="rounded-full bg-profile-yellow/70 px-4 py-2"
                      onPress={onSettingsPress}
                    >
                      <Text className="font-extrabold text-xs text-black/70">
                        부모 설정
                      </Text>
                    </Pressable>
                  </View>

                  <View className="items-center">
                    <View
                      className={`h-48 w-48 items-center justify-center overflow-hidden rounded-3xl ${cardClassName}`}
                    >
                      <CharacterArtwork
                        imageUrl={getCharacterDisplayImageUrl(character)}
                        sizeClassName="h-48 w-48"
                      />
                    </View>

                    <Text className="mt-5 text-center font-extrabold text-3xl text-black">
                      {getCharacterDisplayName(character)}
                    </Text>
                    <Text className="mt-3 text-center font-regular text-base leading-6 text-black/65">
                      {isLoading
                        ? '친구 정보를 불러오는 중이에요.'
                        : getCharacterDescription(character)}
                    </Text>
                  </View>

                  <View className="mt-6 flex-row gap-3">
                    <InfoPill
                      label="태어난 물건"
                      value={detail?.objectName ?? '준비 중'}
                    />
                    <InfoPill
                      label="처음 만난 날"
                      value={formatDateLabel(detail?.createdAt)}
                    />
                  </View>

                  <View className="mt-4 flex-row items-center justify-between rounded-3xl border border-black/5 bg-background-base px-5 py-4">
                    <View>
                      <Text className="font-extrabold text-base text-black">
                        놀이 타이머
                      </Text>
                      <Text className="mt-1 font-bold text-sm text-black/50">
                        대화 전 시간을 정해요.
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      className="rounded-2xl bg-profile-yellow px-6 py-3"
                      onPress={onTimerPress}
                    >
                      <Text className="font-extrabold text-base text-black">
                        {timerMinutes}분
                      </Text>
                    </Pressable>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: isStartingConversation }}
                    className="mt-6 rounded-3xl bg-profile-yellow py-5 shadow-sm"
                    disabled={isStartingConversation || isLoading}
                    onPress={onStartConversationPress}
                  >
                    <Text className="text-center font-extrabold text-lg text-black">
                      같이 놀기
                    </Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 rounded-3xl bg-background-base px-4 py-4">
      <Text className="text-center font-bold text-xs text-black/45">
        {label}
      </Text>
      <Text
        className="mt-2 text-center font-extrabold text-sm text-black"
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

export default CharacterDetailModal;
