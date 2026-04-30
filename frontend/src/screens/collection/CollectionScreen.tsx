import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

import { createHiddenPrompt } from '../../api/character/createHiddenPrompt';
import { deleteHiddenPrompt } from '../../api/character/deleteHiddenPrompt';
import { getCharacter } from '../../api/character/getCharacter';
import { getCharacters } from '../../api/character/getCharacters';
import { getHiddenPrompts } from '../../api/character/getHiddenPrompts';
import { updateHiddenPrompt } from '../../api/character/updateHiddenPrompt';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import type {
  CharacterDetail,
  CharacterSummary,
  HiddenPrompt,
} from '../../types/character';

const DEFAULT_TIMER_MINUTES = 15;
const HIDDEN_PROMPT_LIMIT = 10;
const HIDDEN_PROMPT_MAX_LENGTH = 300;

function CollectionScreen() {
  const queryClient = useQueryClient();
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(
    null,
  );
  const [isDetailSettingsVisible, setIsDetailSettingsVisible] = useState(false);
  const [isTimerModalVisible, setIsTimerModalVisible] = useState(false);
  const [isPromptEditorVisible, setIsPromptEditorVisible] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<HiddenPrompt | null>(null);
  const [promptDraft, setPromptDraft] = useState('');
  const [promptErrorMessage, setPromptErrorMessage] = useState('');
  const [promptActionErrorMessage, setPromptActionErrorMessage] = useState('');
  const [timerMinutes, setTimerMinutes] = useState(DEFAULT_TIMER_MINUTES);
  const selectedProfileQuery = useSelectedProfile();
  const selectedProfileId = selectedProfileQuery.selectedProfileId;

  const charactersQuery = useQuery({
    queryKey: ['characters', selectedProfileId],
    queryFn: () => getCharacters({ profileId: selectedProfileId as number }),
    enabled: selectedProfileId !== null,
  });

  const selectedCharacterQuery = useQuery({
    queryKey: ['character', selectedProfileId, selectedCharacterId],
    queryFn: () =>
      getCharacter({
        profileId: selectedProfileId as number,
        characterId: selectedCharacterId as number,
      }),
    enabled: selectedProfileId !== null && selectedCharacterId !== null,
  });

  const hiddenPromptsQuery = useQuery({
    queryKey: ['hiddenPrompts', selectedCharacterId],
    queryFn: () =>
      getHiddenPrompts({ characterId: selectedCharacterId as number }),
    enabled: selectedCharacterId !== null,
  });

  const createHiddenPromptMutation = useMutation({
    mutationFn: createHiddenPrompt,
    onError: () => {
      setPromptErrorMessage('비밀 규칙을 저장하지 못했어요.');
    },
    onSuccess: (_, variables) => {
      closePromptEditor();
      setPromptActionErrorMessage('');
      queryClient.invalidateQueries({
        queryKey: ['hiddenPrompts', variables.characterId],
      });
    },
  });

  const updateHiddenPromptMutation = useMutation({
    mutationFn: updateHiddenPrompt,
    onError: () => {
      setPromptErrorMessage('비밀 규칙을 고치지 못했어요.');
    },
    onSuccess: (_, variables) => {
      closePromptEditor();
      setPromptActionErrorMessage('');
      queryClient.invalidateQueries({
        queryKey: ['hiddenPrompts', variables.characterId],
      });
    },
  });

  const deleteHiddenPromptMutation = useMutation({
    mutationFn: deleteHiddenPrompt,
    onError: () => {
      setPromptActionErrorMessage('비밀 규칙을 지우지 못했어요.');
    },
    onSuccess: (_, variables) => {
      setPromptActionErrorMessage('');
      queryClient.invalidateQueries({
        queryKey: ['hiddenPrompts', variables.characterId],
      });
    },
  });

  const characters = useMemo(() => {
    return charactersQuery.data?.content ?? [];
  }, [charactersQuery.data]);

  const friendCount = charactersQuery.data?.totalElements ?? characters.length;
  const featured = useMemo(() => {
    if (characters.length === 0) {
      return {
        character: undefined,
        message: '새 친구가 기다리고 있어요',
        cardClassName: PASTEL_CARD_CLASS_NAMES[0],
      };
    }

    const randomIndex = Math.floor(Math.random() * characters.length);
    const character = characters[randomIndex];
    const messageIndex = Math.floor(
      Math.random() * HERO_MESSAGE_TEMPLATES.length,
    );

    return {
      character,
      message: HERO_MESSAGE_TEMPLATES[messageIndex](character.characterName),
      cardClassName: getPastelCardClassName(randomIndex),
    };
  }, [characters]);
  const profileName = selectedProfileQuery.selectedProfile?.name ?? '아이';
  const selectedCharacter =
    selectedCharacterQuery.data ??
    findSelectedCharacter(selectedCharacterId, characters);

  useEffect(() => {
    if (!selectedCharacterQuery.data) {
      return;
    }

    setTimerMinutes(
      selectedCharacterQuery.data.lastTimerMinutes ?? DEFAULT_TIMER_MINUTES,
    );
  }, [selectedCharacterQuery.data]);

  const openCharacterDetail = (
    characterId: number,
    minutes?: number | null,
  ) => {
    setSelectedCharacterId(characterId);
    setIsDetailSettingsVisible(false);
    setPromptActionErrorMessage('');
    setTimerMinutes(minutes ?? DEFAULT_TIMER_MINUTES);
  };

  const closeCharacterDetail = () => {
    setSelectedCharacterId(null);
    setIsDetailSettingsVisible(false);
    setIsTimerModalVisible(false);
    closePromptEditor();
  };

  const openPromptEditor = (prompt: HiddenPrompt | null = null) => {
    setEditingPrompt(prompt);
    setPromptDraft(prompt?.prompt ?? '');
    setPromptErrorMessage('');
    setIsPromptEditorVisible(true);
  };

  const closePromptEditor = () => {
    setEditingPrompt(null);
    setPromptDraft('');
    setPromptErrorMessage('');
    setIsPromptEditorVisible(false);
  };

  useEffect(() => {
    setSelectedCharacterId(null);
    setIsDetailSettingsVisible(false);
    closePromptEditor();
  }, [selectedProfileId]);

  const savePrompt = () => {
    const nextPrompt = promptDraft.trim();

    if (!selectedCharacterId) {
      return;
    }

    if (!nextPrompt) {
      setPromptErrorMessage('비밀 규칙을 입력해주세요.');
      return;
    }

    if (nextPrompt.length > HIDDEN_PROMPT_MAX_LENGTH) {
      setPromptErrorMessage('비밀 규칙은 300자까지 입력할 수 있어요.');
      return;
    }

    if (editingPrompt) {
      updateHiddenPromptMutation.mutate({
        characterId: selectedCharacterId,
        payload: { prompt: nextPrompt },
        promptId: editingPrompt.hiddenPromptId,
      });
      return;
    }

    createHiddenPromptMutation.mutate({
      characterId: selectedCharacterId,
      payload: { prompt: nextPrompt },
    });
  };

  const deletePrompt = (promptId: number) => {
    if (!selectedCharacterId) {
      return;
    }

    deleteHiddenPromptMutation.mutate({
      characterId: selectedCharacterId,
      promptId,
    });
  };

  return (
    <View className="flex-1 bg-background-base px-6 pt-12">
      <Text className="text-center font-extrabold text-3xl text-black">
        캐릭터 도감
      </Text>

      <ScrollView
        className="mt-6 flex-1"
        contentContainerClassName="pb-8"
        showsVerticalScrollIndicator={false}
      >
        <CollectionHero
          character={featured.character}
          cardClassName={featured.cardClassName}
          isLoading={charactersQuery.isLoading}
          message={featured.message}
          onPress={() => {
            if (featured.character) {
              openCharacterDetail(featured.character.characterId);
            }
          }}
        />

        <View className="mb-4 mt-6 flex-row items-end justify-between px-1">
          <View>
            <Text className="font-extrabold text-xl text-black">
              {profileName}의 사물 친구들
            </Text>
            <Text className="mt-1 font-bold text-sm text-black/45">
              같이 놀 친구를 골라보세요.
            </Text>
          </View>
          <View className="rounded-full bg-white px-4 py-2 shadow-sm">
            <Text className="font-extrabold text-sm text-black">
              {friendCount}명
            </Text>
          </View>
        </View>

        {selectedProfileQuery.isLoading ? (
          <CharacterStateCard
            description="선택된 아이 프로필을 확인하고 있어요."
            title="프로필 정보를 불러오는 중이에요"
          />
        ) : selectedProfileQuery.isError ? (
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
        ) : charactersQuery.isError ? (
          <View className="rounded-3xl bg-white px-5 py-6 shadow-sm">
            <Text className="text-center font-extrabold text-base text-error">
              캐릭터를 불러오지 못했어요.
            </Text>
            <Text className="mt-2 text-center font-bold text-sm text-black/45">
              잠시 후 다시 시도해주세요.
            </Text>
          </View>
        ) : charactersQuery.isLoading ? (
          <CharacterLoadingState />
        ) : characters.length > 0 ? (
          <View className="flex-row flex-wrap justify-between gap-y-5">
            {characters.map((character, index) => (
              <CharacterCard
                key={character.characterId}
                cardClassName={getPastelCardClassName(index)}
                character={character}
                onPress={() =>
                  openCharacterDetail(
                    character.characterId,
                    getCharacterMinutes(character),
                  )
                }
              />
            ))}
          </View>
        ) : (
          <EmptyCharacterState />
        )}
      </ScrollView>

      <CharacterDetailModal
        cardClassName={getPastelCardClassName(
          selectedCharacter?.characterId ?? 0,
        )}
        character={selectedCharacter}
        editingPrompt={editingPrompt}
        isSettingsVisible={isDetailSettingsVisible}
        isLoading={selectedCharacterQuery.isLoading}
        isPromptEditorVisible={isPromptEditorVisible}
        isPromptSaving={
          createHiddenPromptMutation.isPending ||
          updateHiddenPromptMutation.isPending
        }
        onCancelPromptEdit={closePromptEditor}
        onChangePromptDraft={setPromptDraft}
        onClose={closeCharacterDetail}
        onCharacterFacePress={() => {
          closePromptEditor();
          setIsDetailSettingsVisible(false);
        }}
        onDeletePrompt={deletePrompt}
        onEditPrompt={openPromptEditor}
        onNewPromptPress={() => openPromptEditor()}
        onSettingsPress={() => setIsDetailSettingsVisible(true)}
        onTimerPress={() => setIsTimerModalVisible(true)}
        promptActionErrorMessage={promptActionErrorMessage}
        promptDraft={promptDraft}
        promptErrorMessage={promptErrorMessage}
        promptsActionPending={deleteHiddenPromptMutation.isPending}
        prompts={hiddenPromptsQuery.data?.prompts ?? []}
        promptsError={hiddenPromptsQuery.isError}
        promptsLoading={hiddenPromptsQuery.isLoading}
        onSavePrompt={savePrompt}
        timerMinutes={timerMinutes}
      />
      <TimerModal
        minutes={timerMinutes}
        onChangeMinutes={setTimerMinutes}
        onClose={() => setIsTimerModalVisible(false)}
        visible={isTimerModalVisible}
      />
    </View>
  );
}

function CollectionHero({
  character,
  cardClassName,
  isLoading,
  message,
  onPress,
}: {
  character?: CharacterSummary;
  cardClassName: string;
  isLoading: boolean;
  message: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="overflow-hidden rounded-3xl bg-white p-5 shadow-sm"
      disabled={!character}
      onPress={onPress}
    >
      <View className="flex-row items-center gap-5">
        <View
          className={`h-32 w-32 items-center justify-center overflow-hidden rounded-3xl ${cardClassName}`}
        >
          {isLoading ? (
            <View className="h-20 w-20 rounded-full bg-white/60" />
          ) : character ? (
            <CharacterArtwork
              imageUrl={character.characterImageUrl}
              sizeClassName="h-32 w-32"
            />
          ) : (
            <CupCharacter />
          )}
        </View>
        <View className="flex-1">
          <Text className="font-extrabold text-2xl leading-8 text-black">
            {character
              ? `${character.characterName}${getParticle(character.characterName, '과', '와')} 놀아볼까요?`
              : '새 친구를 기다리고 있어요'}
          </Text>
          <Text className="mt-2 font-bold text-sm leading-5 text-black/50">
            {message}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function CharacterCard({
  cardClassName,
  character,
  onPress,
}: {
  cardClassName: string;
  character: CharacterSummary | CharacterDetail;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="w-[48%] rounded-3xl border border-black/5 bg-white p-3 shadow-sm"
      onPress={onPress}
    >
      <View
        className={`aspect-square items-center justify-center overflow-hidden rounded-3xl ${cardClassName}`}
      >
        <CharacterArtwork
          imageUrl={character.characterImageUrl}
          sizeClassName="h-40 w-40"
        />
      </View>
      <Text
        className="mt-3 text-center font-extrabold text-lg text-black"
        numberOfLines={1}
      >
        {character.characterName}
      </Text>
    </Pressable>
  );
}

function CharacterDetailModal({
  cardClassName,
  character,
  editingPrompt,
  isSettingsVisible,
  isLoading,
  isPromptEditorVisible,
  isPromptSaving,
  onCancelPromptEdit,
  onChangePromptDraft,
  onCharacterFacePress,
  onDeletePrompt,
  onEditPrompt,
  onNewPromptPress,
  onSettingsPress,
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
  isSettingsVisible: boolean;
  isLoading: boolean;
  isPromptEditorVisible: boolean;
  isPromptSaving: boolean;
  onCancelPromptEdit: () => void;
  onChangePromptDraft: (draft: string) => void;
  onCharacterFacePress: () => void;
  onDeletePrompt: (promptId: number) => void;
  onEditPrompt: (prompt: HiddenPrompt) => void;
  onNewPromptPress: () => void;
  onSettingsPress: () => void;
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

                  <View className="items-center">
                    <Text className="text-center font-extrabold text-2xl text-black">
                      부모 설정
                    </Text>
                    <Text className="mt-2 text-center font-bold text-sm leading-5 text-black/45">
                      {getCharacterSettingsDescription(character.characterName)}
                    </Text>
                  </View>

                  <HiddenPromptSection
                    canAddPrompt={prompts.length < HIDDEN_PROMPT_LIMIT}
                    editingPrompt={editingPrompt}
                    errorMessage={promptActionErrorMessage}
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
                        imageUrl={character.characterImageUrl}
                        sizeClassName="h-48 w-48"
                      />
                    </View>

                    <Text className="mt-5 text-center font-extrabold text-3xl text-black">
                      {character.characterName}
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
                    className="mt-6 rounded-3xl bg-profile-yellow py-5 shadow-sm"
                    onPress={onClose}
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

function HiddenPromptSection({
  canAddPrompt,
  editingPrompt,
  errorMessage,
  isActionPending,
  isEditorVisible,
  isLoading,
  isSaving,
  onCancelEdit,
  onChangeDraft,
  onDeletePrompt,
  onEditPrompt,
  onNewPromptPress,
  onSavePrompt,
  promptDraft,
  promptErrorMessage,
  prompts,
  promptsError,
}: {
  canAddPrompt: boolean;
  editingPrompt: HiddenPrompt | null;
  errorMessage: string;
  isActionPending: boolean;
  isEditorVisible: boolean;
  isLoading: boolean;
  isSaving: boolean;
  onCancelEdit: () => void;
  onChangeDraft: (draft: string) => void;
  onDeletePrompt: (promptId: number) => void;
  onEditPrompt: (prompt: HiddenPrompt) => void;
  onNewPromptPress: () => void;
  onSavePrompt: () => void;
  promptDraft: string;
  promptErrorMessage: string;
  prompts: HiddenPrompt[];
  promptsError: boolean;
}) {
  return (
    <View className="mt-5 rounded-3xl bg-background-base px-5 py-5">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-extrabold text-base text-black">비밀 규칙</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          className={`rounded-full px-4 py-2 ${
            canAddPrompt ? 'bg-profile-yellow' : 'bg-background-gray'
          }`}
          disabled={!canAddPrompt || isActionPending || isEditorVisible}
          onPress={onNewPromptPress}
        >
          <Text className="font-extrabold text-xs text-black">
            {canAddPrompt
              ? `${prompts.length}/${HIDDEN_PROMPT_LIMIT} 추가`
              : '10개 완료'}
          </Text>
        </Pressable>
      </View>

      {errorMessage ? (
        <Text className="mt-3 font-bold text-xs text-error">
          {errorMessage}
        </Text>
      ) : null}

      {isEditorVisible ? (
        <View className="mt-4 rounded-3xl bg-white px-4 py-4">
          <Text className="font-extrabold text-sm text-black">
            {editingPrompt ? '규칙 고치기' : '새 규칙'}
          </Text>
          <TextInput
            className="mt-3 min-h-28 rounded-3xl bg-background-base px-4 py-4 font-regular text-sm leading-5 text-black"
            maxLength={HIDDEN_PROMPT_MAX_LENGTH}
            multiline
            onChangeText={onChangeDraft}
            placeholder="예: 물건을 던지지 않고 소중히 다루도록 알려주세요."
            placeholderTextColor="#9CA3AF"
            textAlignVertical="top"
            value={promptDraft}
          />
          <View className="mt-2 flex-row items-center justify-between">
            <Text className="font-bold text-xs text-error">
              {promptErrorMessage}
            </Text>
            <Text className="font-bold text-xs text-black/40">
              {promptDraft.length}/{HIDDEN_PROMPT_MAX_LENGTH}
            </Text>
          </View>
          <View className="mt-4 flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              className="flex-1 rounded-2xl bg-background-gray py-3"
              disabled={isSaving}
              onPress={onCancelEdit}
            >
              <Text className="text-center font-extrabold text-sm text-black/60">
                취소
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="flex-1 rounded-2xl bg-profile-yellow py-3"
              disabled={isSaving || promptDraft.trim().length === 0}
              onPress={onSavePrompt}
            >
              <Text className="text-center font-extrabold text-sm text-black">
                {isSaving ? '저장 중' : '저장'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {isLoading ? (
        <Text className="mt-4 text-center font-bold text-sm text-black/40">
          비밀 규칙을 불러오는 중이에요.
        </Text>
      ) : promptsError ? (
        <Text className="mt-4 text-center font-bold text-sm text-error">
          비밀 규칙을 불러오지 못했어요.
        </Text>
      ) : prompts.length > 0 ? (
        <View className="mt-4 gap-3">
          {prompts.map((prompt) => (
            <View
              key={prompt.hiddenPromptId}
              className="rounded-3xl bg-white px-4 py-4"
            >
              <Text className="font-regular text-sm leading-5 text-black/75">
                {prompt.prompt}
              </Text>
              <View className="mt-3 flex-row justify-end gap-2">
                <Pressable
                  accessibilityRole="button"
                  className="rounded-full bg-background-base px-4 py-2"
                  disabled={isActionPending || isEditorVisible}
                  onPress={() => onEditPrompt(prompt)}
                >
                  <Text className="font-extrabold text-xs text-black/60">
                    고치기
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  className="rounded-full bg-background-base px-4 py-2"
                  disabled={isActionPending || isEditorVisible}
                  onPress={() => onDeletePrompt(prompt.hiddenPromptId)}
                >
                  <Text className="font-extrabold text-xs text-error">
                    지우기
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          className="mt-4 rounded-3xl bg-white px-5 py-5"
          disabled={isActionPending || isEditorVisible}
          onPress={onNewPromptPress}
        >
          <Text className="text-center font-bold text-sm text-black/40">
            아직 비밀 규칙이 없어요.
          </Text>
          <Text className="mt-1 text-center font-extrabold text-sm text-primary">
            첫 규칙 만들기
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function TimerModal({
  visible,
  minutes,
  onChangeMinutes,
  onClose,
}: {
  visible: boolean;
  minutes: number;
  onChangeMinutes: (minutes: number) => void;
  onClose: () => void;
}) {
  const decrease = () => onChangeMinutes(Math.max(5, minutes - 5));
  const increase = () => onChangeMinutes(Math.min(60, minutes + 5));

  return (
    <Modal animationType="fade" transparent visible={visible}>
      <View className="flex-1 items-center justify-center bg-black/35 px-8">
        <View className="w-full rounded-3xl bg-white p-6 shadow-sm">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-extrabold text-3xl text-black">타이머</Text>
              <Text className="mt-1 font-bold text-sm text-black/45">
                5분부터 60분까지 고를 수 있어요.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              className="h-9 w-9 items-center justify-center rounded-full bg-background-base"
              onPress={onClose}
            >
              <Text className="font-extrabold text-xl text-black/50">×</Text>
            </Pressable>
          </View>
          <View className="mt-8 rounded-3xl bg-profile-yellow px-4 py-6">
            <View className="flex-row items-center justify-center gap-4">
              <TimerControl label="-" onPress={decrease} />
              <View className="rounded-full bg-white px-8 py-3">
                <Text className="font-extrabold text-3xl text-black">
                  {minutes}분
                </Text>
              </View>
              <TimerControl label="+" onPress={increase} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function CharacterArtwork({
  imageUrl,
  sizeClassName,
}: {
  imageUrl: string | null;
  sizeClassName: string;
}) {
  const [hasImageError, setHasImageError] = useState(false);

  if (imageUrl && !hasImageError) {
    return (
      <Image
        className={sizeClassName}
        resizeMode="contain"
        source={{ uri: imageUrl }}
        onError={() => setHasImageError(true)}
      />
    );
  }

  return <CupCharacter />;
}

function CharacterLoadingState() {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-5">
      {[0, 1, 2, 3].map((index) => (
        <View
          key={index}
          className="w-[48%] rounded-3xl border border-black/5 bg-white p-3 shadow-sm"
        >
          <View
            className={`aspect-square rounded-3xl ${getPastelCardClassName(index)}`}
          />
          <View className="mt-4 h-5 w-24 self-center rounded-full bg-black/10" />
        </View>
      ))}
    </View>
  );
}

function CharacterStateCard({
  description,
  title,
  tone = 'default',
}: {
  description: string;
  title: string;
  tone?: 'default' | 'error';
}) {
  return (
    <View className="rounded-3xl bg-white px-5 py-6 shadow-sm">
      <Text
        className={`text-center font-extrabold text-base ${
          tone === 'error' ? 'text-error' : 'text-black'
        }`}
      >
        {title}
      </Text>
      <Text className="mt-2 text-center font-bold text-sm text-black/45">
        {description}
      </Text>
    </View>
  );
}

function EmptyCharacterState() {
  return (
    <View className="mt-8 rounded-3xl border border-black/5 bg-white px-5 py-12 shadow-sm">
      <View className="self-center rounded-full bg-profile-blue p-6">
        <CupCharacter />
      </View>
      <Text className="mt-6 text-center font-extrabold text-lg text-black">
        아직 만난 캐릭터가 없어요.
      </Text>
      <Text className="mt-2 text-center font-bold text-sm leading-5 text-black/45">
        대화를 시작하면 아이와 함께한 친구들이 이곳에 모여요.
      </Text>
    </View>
  );
}

function TimerControl({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="h-10 w-10 items-center justify-center rounded-full bg-white"
      onPress={onPress}
    >
      <Text className="font-extrabold text-2xl text-black">{label}</Text>
    </Pressable>
  );
}

function CupCharacter() {
  return (
    <Svg width={112} height={112} viewBox="0 0 112 112" fill="none">
      <Ellipse cx={56} cy={93} rx={28} ry={6} fill="#000000" opacity={0.08} />
      <Path
        d="M31 32H81L76 83C75 91 68 97 60 97H52C44 97 37 91 36 83L31 32Z"
        fill="#BCEBFF"
        stroke="#6D9AC0"
        strokeWidth={3}
      />
      <Ellipse
        cx={56}
        cy={32}
        rx={26}
        ry={8}
        fill="#F5FDFF"
        stroke="#6D9AC0"
        strokeWidth={3}
      />
      <Path
        d="M31 45C38 49 74 49 81 45"
        stroke="#6D9AC0"
        strokeWidth={2}
        opacity={0.45}
      />
      <Line x1={45} y1={94} x2={42} y2={103} stroke="#6D9AC0" strokeWidth={3} />
      <Line x1={67} y1={94} x2={70} y2={103} stroke="#6D9AC0" strokeWidth={3} />
      <Path
        d="M35 62C24 62 22 73 32 76"
        stroke="#6D9AC0"
        strokeLinecap="round"
        strokeWidth={3}
      />
      <Path
        d="M77 62C88 62 90 73 80 76"
        stroke="#6D9AC0"
        strokeLinecap="round"
        strokeWidth={3}
      />
      <Circle cx={47} cy={65} r={3} fill="#2E4153" />
      <Circle cx={65} cy={65} r={3} fill="#2E4153" />
      <Path
        d="M51 74C54 77 58 77 61 74"
        stroke="#2E4153"
        strokeLinecap="round"
        strokeWidth={2.5}
      />
      <Circle cx={41} cy={73} r={3} fill="#FF9AA9" opacity={0.8} />
      <Circle cx={71} cy={73} r={3} fill="#FF9AA9" opacity={0.8} />
      <Rect
        x={45}
        y={39}
        width={5}
        height={5}
        rx={2.5}
        fill="#FFFFFF"
        opacity={0.7}
      />
      <Rect
        x={61}
        y={48}
        width={4}
        height={4}
        rx={2}
        fill="#FFFFFF"
        opacity={0.6}
      />
    </Svg>
  );
}

function findSelectedCharacter(
  selectedCharacterId: number | null,
  characters: CharacterSummary[],
) {
  if (!selectedCharacterId) {
    return undefined;
  }

  return characters.find(
    (character) => character.characterId === selectedCharacterId,
  );
}

function isCharacterDetail(
  character?: CharacterDetail | CharacterSummary,
): character is CharacterDetail {
  return Boolean(character && 'personalityId' in character);
}

function getCharacterDescription(
  character: CharacterDetail | CharacterSummary,
) {
  if (isCharacterDetail(character) && character.objectName) {
    return `${character.objectName}에서 태어난 ${character.characterName}이에요.`;
  }

  return '아이와 대화하며 조금씩 친해지는 캐릭터예요.';
}

function getCharacterSettingsDescription(characterName: string) {
  return `${characterName}${getParticle(characterName, '이', '가')} 아이와 대화하면서 알려줄 내용이나 지켜야 할 내용을 정해주세요.`;
}

function getCharacterMinutes(character: CharacterSummary | CharacterDetail) {
  if (isCharacterDetail(character)) {
    return character.lastTimerMinutes;
  }

  return null;
}

function formatDateLabel(date: string | null | undefined) {
  if (!date) {
    return '준비 중';
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return '준비 중';
  }

  return `${parsedDate.getMonth() + 1}월 ${parsedDate.getDate()}일`;
}

function getPastelCardClassName(index: number) {
  return PASTEL_CARD_CLASS_NAMES[index % PASTEL_CARD_CLASS_NAMES.length];
}

function getParticle(
  text: string,
  withBatchim: string,
  withoutBatchim: string,
) {
  const lastCharCode = text.charCodeAt(text.length - 1);
  const hangulBaseCode = 0xac00;
  const hangulEndCode = 0xd7a3;

  if (lastCharCode < hangulBaseCode || lastCharCode > hangulEndCode) {
    return withoutBatchim;
  }

  return (lastCharCode - hangulBaseCode) % 28 === 0
    ? withoutBatchim
    : withBatchim;
}

const PASTEL_CARD_CLASS_NAMES = ['bg-background-yellow/40'];

const HERO_MESSAGE_TEMPLATES = [
  (name: string) => `${name}${getParticle(name, '이', '가')} 심심해해요`,
  (name: string) => `${name}${getParticle(name, '이', '가')} 기다리고 있어요`,
  (name: string) => `${name}${getParticle(name, '이', '가')} 같이 놀고 싶대요`,
  (name: string) =>
    `${name}${getParticle(name, '이', '가')} 이야기를 들려달래요`,
];

export default CollectionScreen;
