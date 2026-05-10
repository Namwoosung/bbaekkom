import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createHiddenPrompt } from '../../api/character/createHiddenPrompt';
import { deleteCharacter } from '../../api/character/deleteCharacter';
import { deleteHiddenPrompt } from '../../api/character/deleteHiddenPrompt';
import { getCharacter } from '../../api/character/getCharacter';
import { getCharacters } from '../../api/character/getCharacters';
import { getHiddenPrompts } from '../../api/character/getHiddenPrompts';
import { updateCharacterName } from '../../api/character/updateCharacterName';
import { updateHiddenPrompt } from '../../api/character/updateHiddenPrompt';
import { startConversation } from '../../api/conversation/startConversation';
import CharacterDeleteConfirmModal from '../../components/collection/CharacterDeleteConfirmModal';
import CharacterDetailModal from '../../components/collection/CharacterDetailModal';
import CharacterInventoryScreen from '../../components/collection/CharacterInventoryScreen';
import CharacterNameSetupModal from '../../components/collection/CharacterNameSetupModal';
import PinVerifyModal from '../../components/collection/PinVerifyModal';
import PlazaMainScreen from '../../components/collection/PlazaMainScreen';
import TimerModal from '../../components/collection/TimerModal';
import ConversationLoadingScreen from '../../components/conversation/ConversationLoadingScreen';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { useVerifyPin } from '../../hooks/mypage/useVerifyPin';
import { useConversationStore } from '../../store/useConversationStore';
import type { CharacterSummary, HiddenPrompt } from '../../types/character';
import type { ScreenName } from '../../types/navigation';
import {
  findSelectedCharacter,
  getCharacterDisplayName,
  getCharacterMinutes,
  getPastelCardClassName,
  hasCharacterName,
} from '../../utils/collection/characterDisplay';

const DEFAULT_TIMER_MINUTES = 15;
const HIDDEN_PROMPT_LIMIT = 10;
const HIDDEN_PROMPT_MAX_LENGTH = 300;
const CONVERSATION_LOADING_MIN_MS = 3000;
type CollectionViewMode = 'plaza' | 'inventory';

function CharacterCollectionScreen({
  navigate,
}: {
  navigate: (screen: ScreenName) => void;
}) {
  const queryClient = useQueryClient();
  const setConversation = useConversationStore(
    (state) => state.setConversation,
  );
  const [viewMode, setViewMode] = useState<CollectionViewMode>('plaza');
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(
    null,
  );
  const [selectedCharacterSummary, setSelectedCharacterSummary] =
    useState<CharacterSummary | null>(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [isDetailSettingsVisible, setIsDetailSettingsVisible] = useState(false);
  const [isPinVerifyModalVisible, setIsPinVerifyModalVisible] = useState(false);
  const [isTimerModalVisible, setIsTimerModalVisible] = useState(false);
  const [isDeleteConfirmVisible, setIsDeleteConfirmVisible] = useState(false);
  const [isNameSetupModalVisible, setIsNameSetupModalVisible] = useState(false);
  const [pendingNameSetupCharacter, setPendingNameSetupCharacter] =
    useState<CharacterSummary | null>(null);
  const [isPromptEditorVisible, setIsPromptEditorVisible] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<HiddenPrompt | null>(null);
  const [pin, setPin] = useState('');
  const [pinErrorMessage, setPinErrorMessage] = useState('');
  const [promptDraft, setPromptDraft] = useState('');
  const [promptErrorMessage, setPromptErrorMessage] = useState('');
  const [promptActionErrorMessage, setPromptActionErrorMessage] = useState('');
  const [characterDeleteErrorMessage, setCharacterDeleteErrorMessage] =
    useState('');
  const [characterNameErrorMessage, setCharacterNameErrorMessage] =
    useState('');
  const [timerMinutes, setTimerMinutes] = useState(DEFAULT_TIMER_MINUTES);
  const [conversationLoadingCharacter, setConversationLoadingCharacter] =
    useState<CharacterSummary | null>(null);
  const conversationLoadingStartedAtRef = useRef(0);
  const selectedProfileQuery = useSelectedProfile();
  const selectedProfileId = selectedProfileQuery.selectedProfileId;
  const verifyPinMutation = useVerifyPin();
  const resetPinVerificationRef = useRef(verifyPinMutation.reset);

  useEffect(() => {
    resetPinVerificationRef.current = verifyPinMutation.reset;
  }, [verifyPinMutation.reset]);

  const closePinVerifyModal = useCallback(() => {
    resetPinVerificationRef.current();
    setPin('');
    setPinErrorMessage('');
    setIsPinVerifyModalVisible(false);
  }, []);

  const closePromptEditor = useCallback(() => {
    setEditingPrompt(null);
    setPromptDraft('');
    setPromptErrorMessage('');
    setIsPromptEditorVisible(false);
  }, []);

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

  const deleteCharacterMutation = useMutation({
    mutationFn: deleteCharacter,
    onError: () => {
      setCharacterDeleteErrorMessage(
        '캐릭터를 삭제하지 못했어요. 잠시 후 다시 시도해주세요.',
      );
    },
    onSuccess: async () => {
      setCharacterDeleteErrorMessage('');
      setIsDeleteConfirmVisible(false);
      closeCharacterDetail();
      await queryClient.invalidateQueries({
        queryKey: ['characters', selectedProfileId],
      });
    },
  });

  const updateCharacterNameMutation = useMutation({
    mutationFn: (characterName: string) => {
      const targetCharacterId =
        pendingNameSetupCharacter?.characterId ?? selectedCharacterId;

      if (!selectedProfileId || !targetCharacterId) {
        throw new Error('이름을 설정할 캐릭터 정보가 없습니다.');
      }

      return updateCharacterName({
        profileId: selectedProfileId,
        characterId: targetCharacterId,
        characterName,
      });
    },
    onError: () => {
      setCharacterNameErrorMessage(
        '캐릭터 이름을 저장하지 못했어요. 잠시 후 다시 시도해주세요.',
      );
    },
    onSuccess: async () => {
      const nextSelectedCharacterId =
        pendingNameSetupCharacter?.characterId ?? selectedCharacterId;
      const nextTimerMinutes =
        pendingNameSetupCharacter !== null
          ? getCharacterMinutes(pendingNameSetupCharacter) ??
            DEFAULT_TIMER_MINUTES
          : timerMinutes;

      setCharacterNameErrorMessage('');
      setIsNameSetupModalVisible(false);
      setPendingNameSetupCharacter(null);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['characters', selectedProfileId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['character', selectedProfileId, selectedCharacterId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['recentCharacter', selectedProfileId],
        }),
      ]);

      if (nextSelectedCharacterId) {
        setSelectedCharacterId(nextSelectedCharacterId);
        setIsDetailSettingsVisible(false);
        setPromptActionErrorMessage('');
        setTimerMinutes(nextTimerMinutes);
      }
    },
  });

  const characters = useMemo(() => {
    return charactersQuery.data?.content ?? [];
  }, [charactersQuery.data]);

  const friendCount = charactersQuery.data?.totalElements ?? characters.length;
  const profileName = selectedProfileQuery.selectedProfile?.name ?? '아이';
  const selectedCharacter = isDetailModalVisible
    ? selectedCharacterQuery.data ??
      selectedCharacterSummary ??
      findSelectedCharacter(selectedCharacterId, characters)
    : undefined;

  const startConversationMutation = useMutation({
    mutationFn: () => {
      if (!selectedProfileId || !selectedCharacterQuery.data) {
        throw new Error('대화를 시작할 캐릭터 정보가 없습니다.');
      }

      conversationLoadingStartedAtRef.current = Date.now();
      setConversationLoadingCharacter(selectedCharacterQuery.data);
      return startConversation(selectedProfileId, {
        characterId: selectedCharacterQuery.data.characterId,
        requestedTimerMinutes: timerMinutes,
      });
    },
    onSuccess: async (data) => {
      if (!selectedProfileId || !selectedCharacterQuery.data) {
        return;
      }

      setConversation(
        selectedProfileId,
        data.chatSessionId,
        data.character ?? selectedCharacterQuery.data,
      );
      closeCharacterDetail();
      await waitForMinimumConversationLoading(
        conversationLoadingStartedAtRef.current,
      );
      setConversationLoadingCharacter(null);
      navigate('Conversation');
    },
    onError: () => {
      setConversationLoadingCharacter(null);
    },
  });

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
    const character = findSelectedCharacter(characterId, characters);

    if (character && !hasCharacterName(character)) {
      setCharacterNameErrorMessage('');
      setPendingNameSetupCharacter(character);
      setIsNameSetupModalVisible(true);
      return;
    }

    setSelectedCharacterSummary(character ?? null);
    setSelectedCharacterId(characterId);
    setIsDetailModalVisible(true);
    setIsDetailSettingsVisible(false);
    setPromptActionErrorMessage('');
    setTimerMinutes(minutes ?? DEFAULT_TIMER_MINUTES);
  };

  const closeCharacterDetail = () => {
    setIsDetailModalVisible(false);
    setSelectedCharacterId(null);
    setSelectedCharacterSummary(null);
    setIsDetailSettingsVisible(false);
    closePinVerifyModal();
    setIsTimerModalVisible(false);
    setIsDeleteConfirmVisible(false);
    setIsNameSetupModalVisible(false);
    setPendingNameSetupCharacter(null);
    setCharacterDeleteErrorMessage('');
    setCharacterNameErrorMessage('');
    closePromptEditor();
  };

  const openPinVerifyModal = () => {
    resetPinVerificationRef.current();
    setPin('');
    setPinErrorMessage('');
    setIsPinVerifyModalVisible(true);
  };

  const openPromptEditor = (prompt: HiddenPrompt | null = null) => {
    setEditingPrompt(prompt);
    setPromptDraft(prompt?.prompt ?? '');
    setPromptErrorMessage('');
    setIsPromptEditorVisible(true);
  };

  useEffect(() => {
    setViewMode('plaza');
    setIsDetailModalVisible(false);
    setSelectedCharacterId(null);
    setSelectedCharacterSummary(null);
    setIsDetailSettingsVisible(false);
    setIsNameSetupModalVisible(false);
    setPendingNameSetupCharacter(null);
    closePinVerifyModal();
    closePromptEditor();
  }, [closePinVerifyModal, closePromptEditor, selectedProfileId]);

  useEffect(() => {
    if (!pinErrorMessage) {
      return;
    }

    const timeoutId = setTimeout(() => {
      setPinErrorMessage('');
    }, 1600);

    return () => clearTimeout(timeoutId);
  }, [pinErrorMessage]);

  const verifyParentPin = async () => {
    if (pin.length !== 4) {
      setPinErrorMessage('PIN 4자리를 입력해주세요.');
      return;
    }

    try {
      await verifyPinMutation.mutateAsync({ pin });
      closePinVerifyModal();
      setIsDetailSettingsVisible(true);
    } catch {
      setPin('');
      setPinErrorMessage('PIN이 일치하지 않아요.');
    }
  };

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

  const openDeleteConfirm = () => {
    setCharacterDeleteErrorMessage('');
    setIsDeleteConfirmVisible(true);
  };

  const closeDeleteConfirm = () => {
    if (deleteCharacterMutation.isPending) {
      return;
    }

    setCharacterDeleteErrorMessage('');
    setIsDeleteConfirmVisible(false);
  };

  const confirmDeleteCharacter = () => {
    if (!selectedProfileId || !selectedCharacterId) {
      return;
    }

    deleteCharacterMutation.mutate({
      profileId: selectedProfileId,
      characterId: selectedCharacterId,
    });
  };

  if (startConversationMutation.isPending) {
    return (
      <ConversationLoadingScreen
        character={conversationLoadingCharacter ?? selectedCharacter}
      />
    );
  }

  return (
    <View className="flex-1 bg-background-base">
      {viewMode === 'plaza' ? (
        <PlazaMainScreen
          characters={characters}
          friendCount={friendCount}
          isError={selectedProfileQuery.isError || charactersQuery.isError}
          isLoading={selectedProfileQuery.isLoading || charactersQuery.isLoading}
          onCharacterPress={(character, minutes) =>
            openCharacterDetail(character.characterId, minutes)
          }
          onInventoryPress={() => setViewMode('inventory')}
        />
      ) : (
        <CharacterInventoryScreen
          characters={characters}
          friendCount={friendCount}
          isCharactersError={charactersQuery.isError}
          isCharactersLoading={charactersQuery.isLoading}
          isProfileError={selectedProfileQuery.isError}
          isProfileLoading={selectedProfileQuery.isLoading}
          onBackToPlaza={() => setViewMode('plaza')}
          onCharacterPress={(character, minutes) =>
            openCharacterDetail(character.characterId, minutes)
          }
          profileName={profileName}
          selectedProfileId={selectedProfileId}
        />
      )}

      <CharacterDetailModal
        cardClassName={getPastelCardClassName(
          selectedCharacter?.characterId ?? 0,
        )}
        character={selectedCharacter}
        editingPrompt={editingPrompt}
        isSettingsVisible={isDetailSettingsVisible}
        isLoading={selectedCharacterQuery.isLoading}
        isStartingConversation={startConversationMutation.isPending}
        isPromptEditorVisible={isPromptEditorVisible}
        hiddenPromptLimit={HIDDEN_PROMPT_LIMIT}
        hiddenPromptMaxLength={HIDDEN_PROMPT_MAX_LENGTH}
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
        onDeleteCharacterPress={openDeleteConfirm}
        onDeletePrompt={deletePrompt}
        onEditPrompt={openPromptEditor}
        onNewPromptPress={() => openPromptEditor()}
        onSettingsPress={openPinVerifyModal}
        onStartConversationPress={() => startConversationMutation.mutate()}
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
      <CharacterDeleteConfirmModal
        characterName={
          selectedCharacter ? getCharacterDisplayName(selectedCharacter) : null
        }
        errorMessage={characterDeleteErrorMessage}
        isDeleting={deleteCharacterMutation.isPending}
        onClose={closeDeleteConfirm}
        onConfirm={confirmDeleteCharacter}
        visible={isDeleteConfirmVisible}
      />
      <CharacterNameSetupModal
        defaultName={
          pendingNameSetupCharacter?.characterName ??
          selectedCharacter?.characterName
        }
        errorMessage={characterNameErrorMessage}
        isSaving={updateCharacterNameMutation.isPending}
        objectName={
          pendingNameSetupCharacter?.objectName ?? selectedCharacter?.objectName
        }
        onClose={() => {
          if (updateCharacterNameMutation.isPending) {
            return;
          }

          setCharacterNameErrorMessage(
            '이름을 설정해야 캐릭터 상세 화면으로 이동할 수 있어요.',
          );
          setPendingNameSetupCharacter(null);
          setIsNameSetupModalVisible(false);
        }}
        onSubmit={(name) => updateCharacterNameMutation.mutate(name)}
        visible={isNameSetupModalVisible}
      />
      <PinVerifyModal
        errorMessage={pinErrorMessage}
        isVerifying={verifyPinMutation.isPending}
        onChangePin={(value) => {
          setPin(value.replace(/[^0-9]/g, ''));
          setPinErrorMessage('');
        }}
        onClose={closePinVerifyModal}
        onSubmit={verifyParentPin}
        pin={pin}
        visible={isPinVerifyModalVisible}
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

function waitForMinimumConversationLoading(startedAt: number) {
  const elapsedMs = Date.now() - startedAt;
  const remainingMs = Math.max(0, CONVERSATION_LOADING_MIN_MS - elapsedMs);

  return new Promise<void>((resolve) => {
    setTimeout(resolve, remainingMs);
  });
}

export default CharacterCollectionScreen;
