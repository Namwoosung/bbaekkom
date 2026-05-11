import { useEffect, useMemo, useState } from 'react';
import {
  type GestureResponderEvent,
  ImageBackground,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { usePlazaSpeechBubbleCycle } from '../../hooks/collection/usePlazaSpeechBubbleCycle';
import type { CharacterSummary } from '../../types/character';
import { getCharacterMinutes } from '../../utils/collection/characterDisplay';
import CharacterStateCard from './CharacterStateCard';
import PlazaCharacterSprite, {
  type PlazaCharacterLayout,
} from './PlazaCharacterSprite';

const plazaBackground = require('../../assets/images/collection/backgound.png');
const MAX_PLAZA_CHARACTER_COUNT = 8;
const CHARACTER_REVEAL_INTERVAL_MS = 500;
const GATHER_CHARACTER_MIN_DELAY_MS = 100;
const GATHER_CHARACTER_MAX_DELAY_MS = 500;

function PlazaMainScreen({
  characters,
  friendCount,
  isError,
  isLoading,
  onCharacterPress,
  onInventoryPress,
}: {
  characters: CharacterSummary[];
  friendCount: number;
  isError: boolean;
  isLoading: boolean;
  onCharacterPress: (
    character: CharacterSummary,
    minutes?: number | null,
  ) => void;
  onInventoryPress: () => void;
}) {
  const { height, width } = useWindowDimensions();
  const plazaCharacters = useMemo(
    () => characters.slice(0, MAX_PLAZA_CHARACTER_COUNT),
    [characters],
  );
  const [visibleCharacterCount, setVisibleCharacterCount] = useState(0);
  const [gatherTarget, setGatherTarget] = useState<{
    commandId: number;
    targets: Record<
      number,
      {
        delayMs: number;
        x: number;
        y: number;
      }
    >;
  } | null>(null);
  const visiblePlazaCharacters = useMemo(
    () => plazaCharacters.slice(0, visibleCharacterCount),
    [plazaCharacters, visibleCharacterCount],
  );
  const visibleCharacterIds = useMemo(
    () => visiblePlazaCharacters.map((character) => character.characterId),
    [visiblePlazaCharacters],
  );
  const layouts = useMemo(
    () => createPlazaCharacterLayouts(width, height),
    [height, width],
  );
  const activeBubble = usePlazaSpeechBubbleCycle(visibleCharacterIds);

  useEffect(() => {
    if (isLoading || isError || plazaCharacters.length === 0) {
      setVisibleCharacterCount(0);
      return;
    }

    setVisibleCharacterCount(1);
    const intervalId = setInterval(() => {
      setVisibleCharacterCount((count) => {
        if (count >= plazaCharacters.length) {
          clearInterval(intervalId);
          return count;
        }

        return count + 1;
      });
    }, CHARACTER_REVEAL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [isError, isLoading, plazaCharacters]);

  const handlePlazaPress = (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const shuffledCharacterIds = shuffle(
      visiblePlazaCharacters.map((character) => character.characterId),
    );

    setGatherTarget({
      commandId: Date.now(),
      targets: shuffledCharacterIds.reduce<{
        nextDelayMs: number;
        targets: NonNullable<typeof gatherTarget>['targets'];
      }>(
        (result, characterId, index) => {
          const delayMs =
            index === 0
              ? 0
              : result.nextDelayMs +
                randomInt(
                  GATHER_CHARACTER_MIN_DELAY_MS,
                  GATHER_CHARACTER_MAX_DELAY_MS,
                );

          result.nextDelayMs = delayMs;
          result.targets[characterId] = {
            delayMs,
            x: locationX,
            y: locationY,
          };

          return result;
        },
        { nextDelayMs: 0, targets: {} },
      ).targets,
    });
  };

  return (
    <ImageBackground
      className="flex-1"
      resizeMode="cover"
      source={plazaBackground}
    >
      <View className="flex-1 px-6 pt-12">
        <Pressable
          accessible={false}
          className="absolute inset-0"
          onPress={handlePlazaPress}
        />
        <View className="items-end">
          <View className="flex-row items-center gap-3 rounded-full bg-white/85 px-4 py-3 shadow-sm">
            <Text className="text-sm font-extrabold text-[#2F6B2F]">
              {friendCount}명의 친구
            </Text>
            <Pressable
              accessibilityRole="button"
              className="rounded-full bg-primary px-4 py-2"
              onPress={onInventoryPress}
            >
              <Text className="text-sm font-extrabold text-black">
                모든 친구 보기
              </Text>
            </Pressable>
          </View>
        </View>

        {isLoading ? (
          <View className="mt-44">
            <CharacterStateCard
              description="광장에 친구들을 부르고 있어요."
              title="친구들을 찾는 중이에요"
            />
          </View>
        ) : isError ? (
          <View className="mt-44">
            <CharacterStateCard
              description="잠시 후 다시 시도해주세요."
              title="친구들을 불러오지 못했어요"
              tone="error"
            />
          </View>
        ) : visiblePlazaCharacters.length > 0 ? (
          visiblePlazaCharacters.map((character, index) => (
            <PlazaCharacterSprite
              key={character.characterId}
              character={character}
              gatherTarget={
                gatherTarget?.targets[character.characterId]
                  ? {
                      commandId: gatherTarget.commandId,
                      ...gatherTarget.targets[character.characterId],
                    }
                  : null
              }
              layout={layouts[index]}
              nearbyLayouts={layouts.filter(
                (_, layoutIndex) =>
                  layoutIndex !== index &&
                  layoutIndex < visiblePlazaCharacters.length,
              )}
              speechBubbleMessage={
                activeBubble?.characterId === character.characterId
                  ? activeBubble.message
                  : null
              }
              onPress={() =>
                onCharacterPress(character, getCharacterMinutes(character))
              }
            />
          ))
        ) : null}
      </View>
    </ImageBackground>
  );
}

function shuffle<T>(items: T[]) {
  const shuffledItems = [...items];

  for (let index = shuffledItems.length - 1; index > 0; index -= 1) {
    const targetIndex = Math.floor(Math.random() * (index + 1));
    [shuffledItems[index], shuffledItems[targetIndex]] = [
      shuffledItems[targetIndex],
      shuffledItems[index],
    ];
  }

  return shuffledItems;
}

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function createPlazaCharacterLayouts(width: number, height: number) {
  const plazaTop = height * 0.49;
  const plazaBottom = height * 0.7;
  const plazaHeight = plazaBottom - plazaTop;
  const spriteSize = 96;
  const maxLeft = Math.max(0, width - spriteSize);
  const points = [
    { x: 0.5, y: 0.9 },
    { x: 0.86, y: 0.76 },
    { x: 0.12, y: 0.62 },
    { x: 0.64, y: 0.5 },
    { x: 0.38, y: 0.38 },
    { x: 0.78, y: 0.24 },
    { x: 0.22, y: 0.16 },
    { x: 0.5, y: 0.02 },
  ];

  return points.map((point) => {
    const depth = point.y;
    const top = plazaTop + plazaHeight * point.y - spriteSize * 0.5;
    const left = Math.min(
      maxLeft,
      Math.max(0, width * point.x - spriteSize * 0.5),
    );
    const centerX = left + spriteSize * 0.5;
    const centerY = top + spriteSize * 0.5;
    const minCenterX = spriteSize * 0.5;
    const maxCenterX = width - spriteSize * 0.5;
    const minCenterY = plazaTop;
    const maxCenterY = plazaBottom;

    return {
      bubbleAlign: getBubbleAlign(centerX, width),
      bounds: {
        maxX: maxCenterX - centerX,
        maxY: maxCenterY - centerY,
        minX: minCenterX - centerX,
        minY: minCenterY - centerY,
      },
      centerX,
      centerY,
      left,
      scale: 0.42 + depth * 0.58,
      top,
      zIndex: Math.round(depth * 100),
    };
  }) satisfies PlazaCharacterLayout[];
}

function getBubbleAlign(centerX: number, width: number) {
  if (centerX < width * 0.24) {
    return 'left' as const;
  }

  if (centerX > width * 0.76) {
    return 'right' as const;
  }

  return 'center' as const;
}

export default PlazaMainScreen;
