import { useEffect, useRef, useState } from 'react';

export type PlazaSpecialAction =
  | 'happyJump'
  | 'laughRoll'
  | 'surprise'
  | 'wave'
  | 'wiggle';

const SPECIAL_ACTIONS: PlazaSpecialAction[] = [
  'wave',
  'happyJump',
  'laughRoll',
  'wiggle',
  'surprise',
];

export function usePlazaSpecialActionCycle(seed: number) {
  const [action, setAction] = useState<PlazaSpecialAction>('wave');
  const [triggerKey, setTriggerKey] = useState(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let isMounted = true;

    const scheduleNext = (delay: number) => {
      timeoutRef.current = setTimeout(() => {
        if (!isMounted) {
          return;
        }

        if (Math.random() < 0.32) {
          setAction(getRandomAction());
          setTriggerKey((current) => current + 1);
        }

        scheduleNext(randomBetween(18000, 42000));
      }, delay);
    };

    scheduleNext(8000 + (seed % 5) * 1400 + randomBetween(0, 6500));

    return () => {
      isMounted = false;

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [seed]);

  return { action, triggerKey };
}

function getRandomAction() {
  return SPECIAL_ACTIONS[Math.floor(Math.random() * SPECIAL_ACTIONS.length)];
}

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}
