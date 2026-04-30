import { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

import { getCharacter } from '../../api/character/getCharacter';
import { getCharacters } from '../../api/character/getCharacters';
import { getProfile } from '../../api/profile/getProfile';
import { DEFAULT_PROFILE_ID } from '../../mocks/profile';
import type { CharacterDetail, CharacterSummary } from '../../types/character';

const DEFAULT_TIMER_MINUTES = 15;

function CollectionScreen() {
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(
    null,
  );
  const [isTimerModalVisible, setIsTimerModalVisible] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(DEFAULT_TIMER_MINUTES);

  const charactersQuery = useQuery({
    queryKey: ['characters', DEFAULT_PROFILE_ID],
    queryFn: () => getCharacters({ profileId: DEFAULT_PROFILE_ID }),
  });

  const profileQuery = useQuery({
    queryKey: ['profile', DEFAULT_PROFILE_ID],
    queryFn: () => getProfile(DEFAULT_PROFILE_ID),
  });

  const selectedCharacterQuery = useQuery({
    queryKey: ['character', DEFAULT_PROFILE_ID, selectedCharacterId],
    queryFn: () =>
      getCharacter({
        profileId: DEFAULT_PROFILE_ID,
        characterId: selectedCharacterId as number,
      }),
    enabled: selectedCharacterId !== null,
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
  const profileName = profileQuery.data?.name ?? '아이';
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
    setTimerMinutes(minutes ?? DEFAULT_TIMER_MINUTES);
  };

  const closeCharacterDetail = () => {
    setSelectedCharacterId(null);
    setIsTimerModalVisible(false);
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

        {charactersQuery.isError ? (
          <View className="rounded-3xl bg-white px-5 py-6 shadow-sm">
            <Text className="text-center font-extrabold text-base text-error">
              캐릭터를 불러오지 못했어요.
            </Text>
            <Text className="mt-2 text-center font-bold text-sm text-black/45">
              잠시 후 다시 시도해주세요.
            </Text>
          </View>
        ) : null}

        {charactersQuery.isLoading ? (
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
        isLoading={selectedCharacterQuery.isLoading}
        onClose={closeCharacterDetail}
        onTimerPress={() => setIsTimerModalVisible(true)}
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
  isLoading,
  timerMinutes,
  onClose,
  onTimerPress,
}: {
  cardClassName: string;
  character?: CharacterDetail | CharacterSummary;
  isLoading: boolean;
  timerMinutes: number;
  onClose: () => void;
  onTimerPress: () => void;
}) {
  const visible = Boolean(character);
  const detail = isCharacterDetail(character) ? character : undefined;

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/40">
        <Pressable className="flex-1" onPress={onClose} />
        {character ? (
          <View className="rounded-t-[40px] bg-white px-6 pb-10 pt-4 shadow-lg">
            <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-black/20" />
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
