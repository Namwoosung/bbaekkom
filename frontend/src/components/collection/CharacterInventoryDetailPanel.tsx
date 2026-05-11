import { Pressable, Text, View } from 'react-native';

import type {
  CharacterDetail,
  CharacterSummary,
} from '../../types/character';
import {
  formatDateLabel,
  getCharacterDescription,
  getCharacterDisplayImageUrl,
  getCharacterDisplayName,
  getPastelCardClassName,
  hasCharacterName,
  isCharacterDetail,
} from '../../utils/collection/characterDisplay';
import CharacterArtwork from './CharacterArtwork';

function CharacterInventoryDetailPanel({
  character,
  height,
  isParentMode,
  isLoading,
  isStartingConversation,
  onBackToCharacterPress,
  onDeleteCharacterPress,
  onParentModePress,
  onStartConversationPress,
  onTimerPress,
  timerMinutes,
}: {
  character: CharacterDetail | CharacterSummary;
  height: number;
  isParentMode: boolean;
  isLoading: boolean;
  isStartingConversation: boolean;
  onBackToCharacterPress: () => void;
  onDeleteCharacterPress: () => void;
  onParentModePress: () => void;
  onStartConversationPress: () => void;
  onTimerPress: () => void;
  timerMinutes: number;
}) {
  const detail = isCharacterDetail(character) ? character : undefined;
  const canStartConversation = hasCharacterName(character) && !isLoading;
  const artworkSize = Math.max(122, Math.min(168, height * 0.4));

  return (
    <View
      className="justify-between rounded-3xl bg-white px-5 py-3 shadow-sm"
      style={{ height }}
    >
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-cafeAir text-xs text-black/35">
            {isParentMode ? 'PARENT MODE' : 'CHARACTER'}
          </Text>
          <Text
            className="mt-0.5 max-w-[220px] font-cafe text-xl text-black"
            numberOfLines={1}
          >
            {isParentMode ? '부모 설정' : getCharacterDisplayName(character)}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          className="rounded-full bg-profile-yellow/70 px-4 py-2"
          onPress={isParentMode ? onBackToCharacterPress : onParentModePress}
        >
          <Text className="font-cafe text-xs text-black/70">
            {isParentMode ? '캐릭터' : '부모 설정'}
          </Text>
        </Pressable>
      </View>

      {isParentMode ? (
        <ParentModePanel
          character={character}
          onDeleteCharacterPress={onDeleteCharacterPress}
        />
      ) : (
        <CharacterModePanel
          artworkSize={artworkSize}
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
  artworkSize,
  canStartConversation,
  character,
  detail,
  isLoading,
  isStartingConversation,
  onStartConversationPress,
  onTimerPress,
  timerMinutes,
}: {
  artworkSize: number;
  canStartConversation: boolean;
  character: CharacterDetail | CharacterSummary;
  detail?: CharacterDetail;
  isLoading: boolean;
  isStartingConversation: boolean;
  onStartConversationPress: () => void;
  onTimerPress: () => void;
  timerMinutes: number;
}) {
  return (
    <>
      <View className="items-center justify-center">
        <View
          className={`items-center justify-center overflow-hidden rounded-3xl ${getPastelCardClassName(
            character.characterId,
          )}`}
          style={{
            height: artworkSize,
            width: artworkSize,
          }}
        >
          <CharacterArtwork
            imageUrl={getCharacterDisplayImageUrl(character)}
            sizeClassName="h-full w-full"
          />
        </View>
      </View>

      <Text
        className="text-center font-cafeAir text-sm leading-5 text-black/65"
        numberOfLines={2}
      >
        {isLoading
          ? '친구 정보를 불러오는 중이에요.'
          : getCharacterDescription(character)}
      </Text>

      <View className="flex-row gap-3">
        <InfoPill label="태어난 물건" value={detail?.objectName ?? '준비 중'} />
        <InfoPill label="처음 만난 날" value={formatDateLabel(detail?.createdAt)} />
      </View>

      <View className="flex-row gap-3">
        <Pressable
          accessibilityRole="button"
          className="flex-1 rounded-2xl bg-background-base py-3"
          onPress={onTimerPress}
        >
          <Text className="text-center font-cafe text-base text-black">
            {timerMinutes}분
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{
            disabled: isStartingConversation || !canStartConversation,
          }}
          className="flex-[1.5] rounded-2xl bg-profile-yellow py-3 shadow-sm"
          disabled={isStartingConversation || !canStartConversation}
          onPress={onStartConversationPress}
        >
          <Text className="text-center font-cafe text-base text-black">
            같이 대화하기
          </Text>
        </Pressable>
      </View>
    </>
  );
}

function ParentModePanel({
  character,
  onDeleteCharacterPress,
}: {
  character: CharacterDetail | CharacterSummary;
  onDeleteCharacterPress: () => void;
}) {
  return (
    <View className="flex-1 justify-center gap-4">
      <View className="rounded-3xl bg-background-base px-4 py-5">
        <Text className="text-center font-cafe text-lg text-black">
          {getCharacterDisplayName(character)}
        </Text>
        <Text className="mt-2 text-center font-cafeAir text-sm leading-5 text-black/55">
          히든 프롬프트 없이 캐릭터 관리만 할 수 있어요.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        className="rounded-2xl bg-error/10 py-4"
        onPress={onDeleteCharacterPress}
      >
        <Text className="text-center font-cafe text-base text-error">
          캐릭터 삭제
        </Text>
      </Pressable>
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
