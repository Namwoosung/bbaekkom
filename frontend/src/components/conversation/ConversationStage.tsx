import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { ImageBackground, type LayoutChangeEvent } from 'react-native';

const DAY_START_HOUR = 6;
const NIGHT_START_HOUR = 18;

const GRASSLAND_BACKGROUND = require('../../assets/images/conversation/wallPaper/grassland.png');
const MORNING_BACKGROUND = require('../../assets/images/conversation/wallPaper/amWallPaper.png');
const NIGHT_BACKGROUND = require('../../assets/images/conversation/wallPaper/pmWallPaper.png');
const MORNING_BACKGROUND_CHANCE = 0.3;

type ConversationStageProps = {
  children: ReactNode;
  onLayout?: (event: LayoutChangeEvent) => void;
};

function ConversationStage({ children, onLayout }: ConversationStageProps) {
  const background = useMemo(() => getConversationStageBackground(), []);

  return (
    <ImageBackground
      className="flex-1 px-6 py-8"
      onLayout={onLayout}
      resizeMode="cover"
      source={background}
    >
      {children}
    </ImageBackground>
  );
}

function getConversationStageBackground(date = new Date()) {
  const period = getConversationStagePeriod(date);

  if (period === 'night') {
    return NIGHT_BACKGROUND;
  }

  return Math.random() < MORNING_BACKGROUND_CHANCE
    ? MORNING_BACKGROUND
    : GRASSLAND_BACKGROUND;
}

function getConversationStagePeriod(date = new Date()) {
  const hour = date.getHours();

  if (hour >= DAY_START_HOUR && hour < NIGHT_START_HOUR) {
    return 'day';
  }

  return 'night';
}

export default ConversationStage;
