import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { CharacterSummary } from '../../types/character';
import {
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
  getCharacterMinutes,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';

const RAIL_CARD_SIZE = 92;
const RAIL_CARD_GAP = 10;

function CharacterInventoryRail({
  characters,
  onCharacterPress,
  selectedCharacterId,
}: {
  characters: CharacterSummary[];
  onCharacterPress: (
    character: CharacterSummary,
    minutes?: number | null,
  ) => void;
  selectedCharacterId: number | null;
}) {
  const railRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (!selectedCharacterId) {
      return;
    }

    const selectedIndex = characters.findIndex(
      (character) => character.characterId === selectedCharacterId,
    );

    if (selectedIndex < 0) {
      return;
    }

    railRef.current?.scrollTo({
      animated: true,
      x: Math.max(0, selectedIndex * (RAIL_CARD_SIZE + RAIL_CARD_GAP) - 24),
    });
  }, [characters, selectedCharacterId]);

  return (
    <View className="mt-2">
      <View className="mb-1 flex-row items-center justify-between px-1">
        <Text className="font-cafe text-xs text-black/45">전체 친구</Text>
        <Text className="font-cafe text-xs text-black/55">
          {characters.length}명
        </Text>
      </View>
      <ScrollView
        ref={railRef}
        contentContainerStyle={styles.railContent}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.rail}
      >
        {characters.map((character) => (
          <InventoryRailCard
            key={character.characterId}
            character={character}
            isSelected={character.characterId === selectedCharacterId}
            onPress={() =>
              onCharacterPress(character, getCharacterMinutes(character))
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

function InventoryRailCard({
  character,
  isSelected,
  onPress,
}: {
  character: CharacterSummary;
  isSelected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      className={`items-center justify-center rounded-2xl border bg-white p-2 shadow-sm ${
        isSelected ? 'border-primary' : 'border-black/5'
      }`}
      style={styles.railCard}
      onPress={onPress}
    >
      <View className="items-center justify-center">
        <CharacterArtwork
          imageUrl={getCharacterDisplayImageUrl(character)}
          sizeClassName="h-14 w-14"
        />
      </View>
      <Text
        className="mt-1.5 w-full text-center font-cafe text-[11px] text-black"
        numberOfLines={1}
      >
        {getCharacterDisplayName(character)}
      </Text>
    </Pressable>
  );
}

export default CharacterInventoryRail;

const styles = StyleSheet.create({
  rail: {
    height: 104,
    maxHeight: 104,
  },
  railCard: {
    height: RAIL_CARD_SIZE,
    marginRight: RAIL_CARD_GAP,
    width: RAIL_CARD_SIZE,
  },
  railContent: {
    paddingBottom: 4,
  },
});
