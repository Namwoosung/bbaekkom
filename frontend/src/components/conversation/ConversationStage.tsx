import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';

import SkeletonImageBackground from '../common/SkeletonImageBackground';

const DAY_START_HOUR = 6;
const NIGHT_START_HOUR = 18;

const GRASSLAND_BACKGROUND = require('../../assets/images/webp/conversation/grassland.webp');
const MORNING_BACKGROUND = require('../../assets/images/webp/conversation/amWallPaper.webp');
const NIGHT_BACKGROUND = require('../../assets/images/webp/conversation/pmWallPaper.webp');
const MORNING_BACKGROUND_CHANCE = 0.3;

type ConversationStageProps = {
  children: ReactNode;
  onLayout?: (event: LayoutChangeEvent) => void;
};

function ConversationStage({ children, onLayout }: ConversationStageProps) {
  const stage = useMemo(() => getConversationStageBackground(), []);

  return (
    <SkeletonImageBackground
      className="flex-1 px-6 py-8"
      onLayout={onLayout}
      placeholder={<ConversationBackgroundSkeleton tone={stage.tone} />}
      resizeMode="cover"
      source={stage.source}
    >
      {children}
    </SkeletonImageBackground>
  );
}

function getConversationStageBackground(date = new Date()) {
  const period = getConversationStagePeriod(date);

  if (period === 'night') {
    return { source: NIGHT_BACKGROUND, tone: 'night' as const };
  }

  if (Math.random() < MORNING_BACKGROUND_CHANCE) {
    return { source: MORNING_BACKGROUND, tone: 'morning' as const };
  }

  return { source: GRASSLAND_BACKGROUND, tone: 'day' as const };
}

function ConversationBackgroundSkeleton({
  tone,
}: {
  tone: 'day' | 'morning' | 'night';
}) {
  const isNight = tone === 'night';
  const skyClassName = isNight ? 'bg-[#5C69A8]' : 'bg-[#BFE7FF]';
  const groundClassName = isNight ? 'bg-[#4F8E67]' : 'bg-[#9DDA72]';
  const horizonClassName = isNight ? 'bg-[#7183C8]/60' : 'bg-white/55';

  return (
    <View className={`flex-1 ${skyClassName}`}>
      <View className={`absolute left-0 right-0 top-[36%] h-20 ${horizonClassName}`} />
      <View className={`absolute bottom-0 left-0 right-0 h-[52%] ${groundClassName}`} />
      <View className="absolute bottom-[31%] left-8 h-12 w-28 rounded-full bg-white/35" />
      <View className="absolute bottom-[22%] right-10 h-10 w-24 rounded-full bg-white/25" />
      {isNight ? (
        <>
          <View className="absolute right-12 top-16 h-16 w-16 rounded-full bg-[#FFF4B8]/80" />
          <View className="absolute right-7 top-12 h-16 w-16 rounded-full bg-[#5C69A8]" />
        </>
      ) : (
        <View className="absolute right-10 top-14 h-20 w-20 rounded-full bg-[#FEDA33]/75" />
      )}
    </View>
  );
}

function getConversationStagePeriod(date = new Date()) {
  const hour = date.getHours();

  if (hour >= DAY_START_HOUR && hour < NIGHT_START_HOUR) {
    return 'day';
  }

  return 'night';
}

export default ConversationStage;
