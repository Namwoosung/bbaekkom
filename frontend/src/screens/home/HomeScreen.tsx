import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ActivityIndicator,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';

import { getRecentCharacter } from '../../api/character/getRecentCharacter';
import { startConversation } from '../../api/conversation/startConversation';
import NewFriendCard from '../../components/home/NewFriendCard';
import ProfileChip from '../../components/home/ProfileChip';
import RecentObjectCard from '../../components/home/RecentObjectCard';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { useConversationStore } from '../../store/useConversationStore';
import type { ProfileColorTone } from '../../types/mypage';
import type { ScreenName } from '../../types/navigation';

const DEFAULT_CONVERSATION_MINUTES = 10;
const CARD_GAP = 18;
const SCREEN_SIDE_PADDING = 30;

type HomeScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function HomeScreen({ navigate }: HomeScreenProps) {
  const { width } = useWindowDimensions();
  const [activePageIndex, setActivePageIndex] = useState(0);
  const cardWidth = Math.max(width - SCREEN_SIDE_PADDING * 2, 300);
  const snapInterval = cardWidth + CARD_GAP;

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
  const ageInMonths = useMemo(
    () => getAgeInMonths(selectedProfile?.birthDate),
    [selectedProfile?.birthDate],
  );

  const recentCharacterQuery = useQuery({
    queryKey: ['recentCharacter', selectedProfileId],
    queryFn: () => getRecentCharacter(selectedProfileId as number),
    enabled: selectedProfileId !== null,
  });

  const recentCharacter = recentCharacterQuery.data ?? null;
  const hasRecentCharacter =
    !recentCharacterQuery.isError && recentCharacter !== null;
  const requestedTimerMinutes =
    recentCharacter?.lastTimerMinutes ?? DEFAULT_CONVERSATION_MINUTES;
  const pageCount = hasRecentCharacter ? 2 : 1;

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
      <View className="flex-1">
        <View className="bg-white p-6">
          <ProfileChip
            colorTone={profileColorTone}
            profileName={selectedProfile?.name ?? '아이'}
          />
        </View>

        {recentCharacterQuery.isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#FFD21E" size="large" />
          </View>
        ) : (
          <View className="flex-1">
            <ScrollView
              key={`${selectedProfileId ?? 'none'}-${
                hasRecentCharacter ? 'recent' : 'new'
              }`}
              horizontal
              className="mt-2 flex-1"
              contentContainerStyle={{
                gap: CARD_GAP,
                paddingHorizontal: SCREEN_SIDE_PADDING,
              }}
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              snapToInterval={snapInterval}
              snapToStart
              onMomentumScrollEnd={(event) => {
                const nextIndex = Math.round(
                  event.nativeEvent.contentOffset.x / snapInterval,
                );
                setActivePageIndex(Math.min(nextIndex, pageCount - 1));
              }}
            >
              {hasRecentCharacter ? (
                <RecentObjectCard
                  cardWidth={cardWidth}
                  recentCharacter={recentCharacter}
                  isStartingConversation={
                    startConversationMutation.isPending || !selectedProfileId
                  }
                  onStartConversationPress={() =>
                    startConversationMutation.mutate()
                  }
                />
              ) : null}

              <NewFriendCard
                cardWidth={cardWidth}
                onPress={handleNewFriendPress}
              />
            </ScrollView>

            {pageCount > 1 ? (
              <View className="flex-row justify-center gap-2 pb-6">
                {Array.from({ length: pageCount }).map((_, index) => (
                  <View
                    key={index}
                    className={`size-4 rounded-full ${
                      activePageIndex === index ? 'bg-black/70' : 'bg-black/10'
                    }`}
                  />
                ))}
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );

  function handleNewFriendPress() {
    navigate('ObjectInAppCamera');
  }
}

function getProfileTone(index: number): ProfileColorTone {
  const tones: ProfileColorTone[] = ['blue', 'yellow', 'pink', 'green'];
  return tones[index % tones.length];
}

function getAgeInMonths(birthDate: string | null | undefined) {
  if (!birthDate) {
    return null;
  }

  const birthday = new Date(birthDate);

  if (Number.isNaN(birthday.getTime())) {
    return null;
  }

  const today = new Date();
  const years = today.getFullYear() - birthday.getFullYear();
  const months = today.getMonth() - birthday.getMonth();
  const dayOffset = today.getDate() < birthday.getDate() ? -1 : 0;

  return Math.max(0, years * 12 + months + dayOffset);
}

export default HomeScreen;
