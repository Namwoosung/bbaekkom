import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { deleteCharacter } from '../../api/character/deleteCharacter';
import { getCharacter } from '../../api/character/getCharacter';
import { getCharacters } from '../../api/character/getCharacters';
import { updateCharacterName } from '../../api/character/updateCharacterName';
import { startConversation } from '../../api/conversation/startConversation';
import CharacterDeleteConfirmModal from '../../components/collection/CharacterDeleteConfirmModal';
import CharacterInventoryScreen from '../../components/collection/CharacterInventoryScreen';
import CharacterNameSetupModal from '../../components/collection/CharacterNameSetupModal';
import PlazaMainScreen from '../../components/collection/PlazaMainScreen';
import TimerModal from '../../components/collection/TimerModal';
import ConversationLoadingScreen from '../../components/conversation/ConversationLoadingScreen';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { useConversationStore } from '../../store/useConversationStore';
import type { CharacterSummary } from '../../types/character';
import type { ScreenName } from '../../types/navigation';
import {
  findSelectedCharacter,
  getCharacterDisplayName,
  getCharacterMinutes,
  hasCharacterName,
} from '../../utils/collection/characterDisplay';

const DEFAULT_TIMER_MINUTES = 15;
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
  const [isTimerModalVisible, setIsTimerModalVisible] = useState(false);
  const [isDeleteConfirmVisible, setIsDeleteConfirmVisible] = useState(false);
  const [isNameSetupModalVisible, setIsNameSetupModalVisible] = useState(false);
  const [pendingNameSetupCharacter, setPendingNameSetupCharacter] =
    useState<CharacterSummary | null>(null);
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
      resetSelectedCharacter();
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
        setTimerMinutes(nextTimerMinutes);
      }
    },
  });

  const characters = useMemo(() => {
    return charactersQuery.data?.content ?? [];
  }, [charactersQuery.data]);

  const friendCount = charactersQuery.data?.totalElements ?? characters.length;
  const profileName = selectedProfileQuery.selectedProfile?.name ?? '아이';
  const selectedCharacter =
    selectedCharacterQuery.data ??
    selectedCharacterSummary ??
    findSelectedCharacter(selectedCharacterId, characters);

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
      resetSelectedCharacter();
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

  useEffect(() => {
    if (
      viewMode !== 'inventory' ||
      selectedCharacterId !== null ||
      characters.length === 0
    ) {
      return;
    }

    const firstCharacter = characters[0];
    setSelectedCharacterSummary(firstCharacter);
    setSelectedCharacterId(firstCharacter.characterId);
    setTimerMinutes(getCharacterMinutes(firstCharacter) ?? DEFAULT_TIMER_MINUTES);
  }, [characters, selectedCharacterId, viewMode]);

  const selectInventoryCharacter = (
    character: CharacterSummary,
    minutes?: number | null,
  ) => {
    if (!hasCharacterName(character)) {
      setCharacterNameErrorMessage('');
      setPendingNameSetupCharacter(character);
      setIsNameSetupModalVisible(true);
      return;
    }

    setSelectedCharacterSummary(character);
    setSelectedCharacterId(character.characterId);
    setTimerMinutes(minutes ?? DEFAULT_TIMER_MINUTES);
  };

  const resetSelectedCharacter = () => {
    setSelectedCharacterId(null);
    setSelectedCharacterSummary(null);
    setIsTimerModalVisible(false);
    setIsDeleteConfirmVisible(false);
    setIsNameSetupModalVisible(false);
    setPendingNameSetupCharacter(null);
    setCharacterDeleteErrorMessage('');
    setCharacterNameErrorMessage('');
  };

  useEffect(() => {
    setViewMode('plaza');
    setSelectedCharacterId(null);
    setSelectedCharacterSummary(null);
    setIsNameSetupModalVisible(false);
    setPendingNameSetupCharacter(null);
  }, [selectedProfileId]);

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
          isError={selectedProfileQuery.isError || charactersQuery.isError}
          isLoading={selectedProfileQuery.isLoading || charactersQuery.isLoading}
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
            selectInventoryCharacter(character, minutes)
          }
          isDetailLoading={selectedCharacterQuery.isLoading}
          isStartingConversation={startConversationMutation.isPending}
          onDeleteCharacterPress={openDeleteConfirm}
          onStartConversationPress={() => startConversationMutation.mutate()}
          onTimerPress={() => setIsTimerModalVisible(true)}
          profileName={profileName}
          selectedCharacter={selectedCharacter}
          selectedCharacterId={selectedCharacterId}
          selectedProfileId={selectedProfileId}
          timerMinutes={timerMinutes}
        />
      )}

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
