import { useMemo } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ScrollView, View } from 'react-native';

import { getRecentCharacter } from '../../api/character/getRecentCharacter';
import { startConversation } from '../../api/conversation/startConversation';
import EmptyFriendCard from '../../components/home/EmptyFriendCard';
import NewFriendCard from '../../components/home/NewFriendCard';
import ProfileChip from '../../components/home/ProfileChip';
import RecentCharacterStateCard from '../../components/home/RecentCharacterStateCard';
import RecentObjectCard from '../../components/home/RecentObjectCard';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { getShouldHideCaptureGuide } from '../../services/captureGuidePreference';
import { useCaptureGuideModalStore } from '../../store/useCaptureGuideModalStore';
import { useConversationStore } from '../../store/useConversationStore';
import { useImageUploadModalStore } from '../../store/useImageUploadModalStore';
import type { ProfileColorTone } from '../../types/mypage';
import type { ScreenName } from '../../types/navigation';

const DEFAULT_CONVERSATION_MINUTES = 10;
const SHOULD_USE_RECENT_CHARACTER_API = false;

type HomeScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function HomeScreen({ navigate }: HomeScreenProps) {
  const openCaptureGuideModal = useCaptureGuideModalStore(
    (state) => state.open,
  );
  const openImageUploadModal = useImageUploadModalStore((state) => state.open);
  const setConversation = useConversationStore(
    (state) => state.setConversation,
  );
  const {
    data: profiles = [],
    selectedProfile,
    selectedProfileId,
  } = useSelectedProfile();
  const profileColorTone = useMemo(() => {
    const profileIndex = profiles.findIndex(
      (profile) => profile.profileId === selectedProfile?.profileId,
    );

    return getProfileTone(profileIndex >= 0 ? profileIndex : 0);
  }, [profiles, selectedProfile?.profileId]);

  const recentCharacterQuery = useQuery({
    queryKey: ['recentCharacter', selectedProfileId],
    queryFn: () => getRecentCharacter(selectedProfileId as number),
    enabled: SHOULD_USE_RECENT_CHARACTER_API && selectedProfileId !== null,
  });

  const recentCharacter = SHOULD_USE_RECENT_CHARACTER_API
    ? (recentCharacterQuery.data ?? null)
    : null;
  const requestedTimerMinutes =
    recentCharacter?.lastTimerMinutes ?? DEFAULT_CONVERSATION_MINUTES;

  const startConversationMutation = useMutation({
    mutationFn: () => {
      if (!selectedProfileId || !recentCharacter) {
        throw new Error(
          'Selected profile and recent character are required to start conversation.',
        );
      }

      return startConversation(selectedProfileId, {
        characterId: recentCharacter.characterId,
        requestedTimerMinutes,
      });
    },
    onError: (error) => {
      console.log('대화 시작 실패:', error);
    },
    onSuccess: (data) => {
      console.log('대화 시작 성공:', data.chatSessionId);
      setConversation(
        selectedProfileId as number,
        data.chatSessionId,
        data.character ?? recentCharacter,
      );
      navigate('Conversation');
    },
  });

  return (
    <View className="flex-1 bg-background-base">
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow pb-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="px-8 pt-5">
          <ProfileChip
            colorTone={profileColorTone}
            profileName={selectedProfile?.name ?? '아이'}
          />
        </View>

        <View className="flex-1 bg-background-base px-8 pb-5 pt-10">
          {SHOULD_USE_RECENT_CHARACTER_API && recentCharacterQuery.isLoading ? (
            <RecentCharacterStateCard
              description="최근에 대화한 친구를 확인하고 있어요."
              title="잠시만 기다려주세요"
              type="loading"
            />
          ) : SHOULD_USE_RECENT_CHARACTER_API &&
            recentCharacterQuery.isError ? (
            <RecentCharacterStateCard
              description="네트워크 상태를 확인한 뒤 다시 시도해주세요."
              title="최근 친구를 불러오지 못했어요"
              type="error"
            />
          ) : recentCharacter ? (
            <RecentObjectCard
              recentCharacter={recentCharacter}
              isStartingConversation={
                startConversationMutation.isPending || !selectedProfileId
              }
              onStartConversationPress={() =>
                startConversationMutation.mutate()
              }
            />
          ) : (
            <EmptyFriendCard />
          )}

          <NewFriendCard onPress={handleNewFriendPress} />
        </View>
      </ScrollView>
    </View>
  );

  async function handleNewFriendPress() {
    if (await getShouldHideCaptureGuide()) {
      openImageUploadModal();
      return;
    }

    openCaptureGuideModal();
  }
}

function getProfileTone(index: number): ProfileColorTone {
  const tones: ProfileColorTone[] = ['blue', 'yellow', 'pink', 'green'];
  return tones[index % tones.length];
}

export default HomeScreen;
