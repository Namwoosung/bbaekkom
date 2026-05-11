import { useCallback, useEffect, useRef } from 'react';
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export type PlazaCharacterIdleAnimationConfig = {
  baseScale: number;
  baseZIndex: number;
  bounds: {
    maxX: number;
    maxY: number;
    minX: number;
    minY: number;
  };
  collisionPoints: Array<{
    x: number;
    y: number;
  }>;
  delay: number;
  gatherTarget?: {
    commandId: number;
    delayMs: number;
    x: number;
    y: number;
  } | null;
  hopHeight: number;
  perspectiveStrength: number;
};

export function usePlazaCharacterIdleAnimation({
  baseScale,
  baseZIndex,
  bounds,
  collisionPoints,
  delay,
  gatherTarget,
  hopHeight,
  perspectiveStrength,
}: PlazaCharacterIdleAnimationConfig) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const bounce = useSharedValue(0);
  const scale = useSharedValue(baseScale);
  const collisionPointsRef = useRef(collisionPoints);
  const lastGatherCommandIdRef = useRef<number | null>(null);
  const scheduleNextHopRef = useRef<((nextDelay: number) => void) | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    collisionPointsRef.current = collisionPoints;
  }, [collisionPoints]);

  const animateHop = useCallback(
    (target: { x: number; y: number }, hopCount: number) => {
      const xSteps = createSteps(translateX.value, target.x, hopCount);
      const ySteps = createSteps(translateY.value, target.y, hopCount);
      const hopDurations = Array.from({ length: hopCount }, () =>
        randomBetween(180, 320),
      );

      translateX.value = withSequence(
        ...xSteps.map((stepX, index) =>
          withTiming(stepX, {
            duration: hopDurations[index],
            easing: Easing.out(Easing.quad),
          }),
        ),
      );
      translateY.value = withSequence(
        ...ySteps.map((stepY, index) =>
          withTiming(stepY, {
            duration: hopDurations[index],
            easing: Easing.out(Easing.quad),
          }),
        ),
      );
      scale.value = withSequence(
        ...ySteps.map((stepY, index) =>
          withTiming(
            clamp(baseScale + stepY * perspectiveStrength, 0.48, 1.14),
            {
              duration: hopDurations[index],
              easing: Easing.out(Easing.quad),
            },
          ),
        ),
      );
      bounce.value = withSequence(
        ...hopDurations.flatMap((duration) => [
          withTiming(1, {
            duration: duration * 0.42,
            easing: Easing.out(Easing.quad),
          }),
          withTiming(0, {
            duration: duration * 0.58,
            easing: Easing.in(Easing.quad),
          }),
        ]),
      );

      return hopDurations.reduce((total, duration) => total + duration, 0);
    },
    [baseScale, bounce, perspectiveStrength, scale, translateX, translateY],
  );

  useEffect(() => {
    let isMounted = true;

    const scheduleNextHop = (nextDelay: number) => {
      timeoutRef.current = setTimeout(() => {
        if (!isMounted) {
          return;
        }

        if (Math.random() < 0.42) {
          scheduleNextHop(randomBetween(2400, 6200));
          return;
        }

        const hopCount = randomInt(1, 3);
        const target = getNextTarget(
          translateX.value,
          translateY.value,
          bounds,
          collisionPointsRef.current,
        );
        const totalDuration = animateHop(target, hopCount);

        scheduleNextHop(totalDuration + randomBetween(2400, 6200));
      }, nextDelay);
    };

    scheduleNextHopRef.current = scheduleNextHop;
    scheduleNextHop(delay + randomBetween(900, 3600));

    return () => {
      isMounted = false;
      scheduleNextHopRef.current = null;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [
    animateHop,
    baseScale,
    baseZIndex,
    bounce,
    bounds,
    delay,
    hopHeight,
    perspectiveStrength,
    scale,
    translateX,
    translateY,
  ]);

  useEffect(() => {
    if (
      !gatherTarget ||
      lastGatherCommandIdRef.current === gatherTarget.commandId
    ) {
      return;
    }

    lastGatherCommandIdRef.current = gatherTarget.commandId;

    const gatherTimeoutId = setTimeout(() => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      const target = {
        x: clamp(gatherTarget.x, bounds.minX, bounds.maxX),
        y: clamp(gatherTarget.y, bounds.minY, bounds.maxY),
      };
      const totalDuration = animateHop(target, 2);

      scheduleNextHopRef.current?.(totalDuration + randomBetween(2400, 6200));
    }, gatherTarget.delayMs);

    return () => clearTimeout(gatherTimeoutId);
  }, [animateHop, bounds, gatherTarget]);

  return useAnimatedStyle(() => ({
    zIndex: Math.max(1, Math.round(baseZIndex + translateY.value)),
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value - hopHeight * bounce.value },
      { scale: scale.value },
    ],
  }));
}

function getNextTarget(
  currentX: number,
  currentY: number,
  bounds: PlazaCharacterIdleAnimationConfig['bounds'],
  collisionPoints: PlazaCharacterIdleAnimationConfig['collisionPoints'],
) {
  const maxXStep = Math.max(10, (bounds.maxX - bounds.minX) * 0.24);
  const maxYStep = Math.max(8, (bounds.maxY - bounds.minY) * 0.22);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const candidate = {
      x: getBoundedStep(currentX, bounds.minX, bounds.maxX, maxXStep),
      y: getBoundedStep(currentY, bounds.minY, bounds.maxY, maxYStep),
    };

    if (!canCollide(candidate, collisionPoints)) {
      return candidate;
    }
  }

  return { x: currentX, y: currentY };
}

function canCollide(
  target: { x: number; y: number },
  collisionPoints: PlazaCharacterIdleAnimationConfig['collisionPoints'],
) {
  return collisionPoints.some((point) => {
    const distanceX = Math.abs(target.x - point.x);
    const distanceY = Math.abs(target.y - point.y);
    const normalizedDistance = distanceX / 62 + distanceY / 44;

    return (distanceX < 66 && distanceY < 46) || normalizedDistance < 1.35;
  });
}

function getBoundedStep(
  current: number,
  min: number,
  max: number,
  maxStep: number,
) {
  const availableMin = Math.max(min, current - maxStep);
  const availableMax = Math.min(max, current + maxStep);

  return randomBetween(availableMin, availableMax);
}

function createSteps(from: number, to: number, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const progress = (index + 1) / count;
    const wobble = index === count - 1 ? 0 : randomBetween(-1.2, 1.2);

    return from + (to - from) * progress + wobble;
  });
}

function randomInt(min: number, max: number) {
  return Math.floor(randomBetween(min, max + 1));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
