import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  type GestureResponderEvent,
  StyleSheet,
  View,
} from 'react-native';

import type { CharacterStagePoint } from './useCharacterStageMotion';

export type BubbleTarget = {
  id: number;
  point: CharacterStagePoint;
};

type Bubble = {
  id: number;
  x: number;
  y: number;
  point: CharacterStagePoint;
  size: number;
  state: 'idle' | 'popping';
};

type BubblePlaygroundProps = {
  enabled: boolean;
  onTargetChange: (target: BubbleTarget | null) => void;
  poppedBubbleId: number | null;
};

type BubbleGraphicProps = {
  size: number;
};

const MAX_BUBBLES = 5;
const DEFAULT_BUBBLE_SIZE = 54;
const POP_ANIMATION_MS = 260;
const MIN_BUBBLE_PERSPECTIVE_SCALE = 0.26;
const MAX_BUBBLE_PERSPECTIVE_SCALE = 1.18;

function BubblePlayground({
  enabled,
  onTargetChange,
  poppedBubbleId,
}: BubblePlaygroundProps) {
  const [layout, setLayout] = useState({ height: 0, width: 0, x: 0, y: 0 });
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const nextBubbleIdRef = useRef(1);

  const activeTarget = useMemo(() => {
    const nextBubble = bubbles.find((bubble) => bubble.state === 'idle');

    if (!nextBubble) {
      return null;
    }

    return {
      id: nextBubble.id,
      point: nextBubble.point,
    };
  }, [bubbles]);

  useEffect(() => {
    onTargetChange(activeTarget);
  }, [activeTarget, onTargetChange]);

  useEffect(() => {
    if (!poppedBubbleId) {
      return;
    }

    setBubbles((currentBubbles) =>
      currentBubbles.map((bubble) =>
        bubble.id === poppedBubbleId ? { ...bubble, state: 'popping' } : bubble,
      ),
    );

    const removeTimer = setTimeout(() => {
      setBubbles((currentBubbles) =>
        currentBubbles.filter((bubble) => bubble.id !== poppedBubbleId),
      );
    }, POP_ANIMATION_MS);

    return () => {
      clearTimeout(removeTimer);
    };
  }, [poppedBubbleId]);

  function handleLayout(event: LayoutChangeEvent) {
    setLayout(event.nativeEvent.layout);
  }

  function handleTouch(event: GestureResponderEvent) {
    if (!enabled || !layout.width || !layout.height) {
      return;
    }

    createBubbleAt(event.nativeEvent.locationX, event.nativeEvent.locationY);
  }

  function createBubbleAt(rawX: number, rawY: number) {
    const depth = clamp(rawY / Math.max(layout.height, 1), 0, 1);
    const perspectiveDepth = depth * depth;
    const perspectiveScale =
      MIN_BUBBLE_PERSPECTIVE_SCALE +
      perspectiveDepth *
        (MAX_BUBBLE_PERSPECTIVE_SCALE - MIN_BUBBLE_PERSPECTIVE_SCALE);
    const size = (DEFAULT_BUBBLE_SIZE + Math.random() * 18) * perspectiveScale;
    const halfSize = size / 2;
    const x = clamp(rawX, halfSize, layout.width - halfSize);
    const y = clamp(rawY, halfSize, layout.height - halfSize);
    const id = nextBubbleIdRef.current;
    nextBubbleIdRef.current += 1;

    setBubbles((currentBubbles) => [
      ...currentBubbles.slice(Math.max(currentBubbles.length - MAX_BUBBLES + 1, 0)),
      {
        id,
        point: {
          x: layout.x + x,
          y: layout.y + y,
        },
        size,
        state: 'idle',
        x,
        y,
      },
    ]);
  }

  return (
    <View
      onLayout={handleLayout}
      onStartShouldSetResponder={() => enabled}
      onResponderRelease={handleTouch}
      pointerEvents={enabled ? 'box-only' : 'none'}
      style={StyleSheet.absoluteFill}
    >
      {bubbles.map((bubble) => (
        <BubbleItem bubble={bubble} key={bubble.id} />
      ))}
    </View>
  );
}

function BubbleItem({ bubble }: { bubble: Bubble }) {
  const floatProgress = useRef(new Animated.Value(0)).current;
  const popProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(floatProgress, {
          duration: 1500 + Math.random() * 500,
          easing: Easing.inOut(Easing.sin),
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(floatProgress, {
          duration: 1500 + Math.random() * 500,
          easing: Easing.inOut(Easing.sin),
          toValue: 0,
          useNativeDriver: true,
        }),
      ]),
    );

    floatAnimation.start();

    return () => {
      floatAnimation.stop();
    };
  }, [floatProgress]);

  useEffect(() => {
    if (bubble.state !== 'popping') {
      return;
    }

    popProgress.setValue(0);
    Animated.timing(popProgress, {
      duration: POP_ANIMATION_MS,
      easing: Easing.out(Easing.cubic),
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [bubble.state, popProgress]);

  const translateY = floatProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -26],
  });
  const translateX = floatProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 8],
  });
  const bubbleScale = popProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.34],
  });
  const bubbleOpacity = popProgress.interpolate({
    inputRange: [0, 0.58, 1],
    outputRange: [1, 0.45, 0],
  });
  const popScale = popProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1.45],
  });
  const popOpacity = popProgress.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 1, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.bubbleRoot,
        {
          height: bubble.size,
          left: bubble.x - bubble.size / 2,
          top: bubble.y - bubble.size / 2,
          transform: [{ translateX }, { translateY }],
          width: bubble.size,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.popRing,
          {
            opacity: popOpacity,
            transform: [{ scale: popScale }],
          },
        ]}
      />
      <Animated.View
        style={[
          {
            opacity: bubbleOpacity,
            transform: [{ scale: bubbleScale }],
          },
        ]}
      >
        <BubbleGraphic size={bubble.size} />
      </Animated.View>
    </Animated.View>
  );
}

export function BubbleGraphic({ size }: BubbleGraphicProps) {
  return (
    <View
      style={[
        styles.bubble,
        {
          height: size,
          width: size,
        },
      ]}
    >
      <View style={styles.bubbleHighlight} />
      <View style={styles.bubbleReflection} />
    </View>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

const styles = StyleSheet.create({
  bubbleRoot: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
  },
  bubble: {
    backgroundColor: 'rgba(190, 244, 255, 0.24)',
    borderColor: 'rgba(255, 255, 255, 0.82)',
    borderWidth: 2,
    overflow: 'hidden',
    borderRadius: 999,
  },
  bubbleHighlight: {
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    borderRadius: 999,
    height: '26%',
    left: '22%',
    position: 'absolute',
    top: '18%',
    width: '26%',
  },
  bubbleReflection: {
    borderColor: 'rgba(115, 219, 255, 0.58)',
    borderRadius: 999,
    borderWidth: 2,
    bottom: '13%',
    height: '34%',
    position: 'absolute',
    right: '13%',
    width: '34%',
  },
  popRing: {
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 999,
    borderWidth: 3,
    height: '86%',
    position: 'absolute',
    width: '86%',
  },
});

export default BubblePlayground;
