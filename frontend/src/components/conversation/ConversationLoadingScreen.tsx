import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { startConversation } from '../../api/conversation/startConversation';
import { subscribeConversation } from '../../api/conversation/subscribeConversation';
import { useVADRecorder } from '../../hooks/useVADRecorder';
import { useAuthStore } from '../../store/useAuthStore';
import { useConversationStore } from '../../store/useConversationStore';
import type { CharacterDetail, CharacterSummary } from '../../types/character';
import type { ConversationSubscription } from '../../types/conversation';
import CompositedCharacterArtwork from '../character/CompositedCharacterArtwork';

type ConversationLoadingScreenProps = {
  character?: CharacterDetail | CharacterSummary | null;
  onCancel?: () => void;
  onReady?: () => void;
  profileId?: number;
  requestedTimerMinutes?: number;
};

type ConversationStoreSnapshot = ReturnType<typeof useConversationStore.getState>;
type AudioReadinessRecorder = Pick<
  ReturnType<typeof useVADRecorder>,
  'startMonitoring' | 'stopMonitoring'
>;

const CHARACTER_SIZE = 244;
const CONVERSATION_LOADING_MIN_MS = 3000;
const CONVERSATION_SSE_READY_TIMEOUT_MS = 5000;
const CONVERSATION_AUDIO_READY_SAMPLE_MS = 900;
const ZZZ_ITEMS = [
  { delay: 0, size: 18, x: 80 },
  { delay: 380, size: 24, x: 122 },
  { delay: 760, size: 30, x: 166 },
] as const;

function ConversationLoadingScreen({
  character,
  onCancel,
  onReady,
  profileId,
  requestedTimerMinutes,
}: ConversationLoadingScreenProps) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const { startMonitoring, stopMonitoring } = useVADRecorder();
  const resetConversation = useConversationStore(
    (state) => state.resetConversation,
  );
  const setConversation = useConversationStore(
    (state) => state.setConversation,
  );
  const setConversationCharacter = useConversationStore(
    (state) => state.setConversationCharacter,
  );
  const setConnectionStatus = useConversationStore(
    (state) => state.setConnectionStatus,
  );
  const setConversationErrorMessage = useConversationStore(
    (state) => state.setErrorMessage,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState(
    '잠시만 기다려 주세요',
  );
  const [retryKey, setRetryKey] = useState(0);
  const activeAttemptRef = useRef(0);
  const breatheProgress = useSharedValue(0);
  const sleepTilt = useSharedValue(0);
  const zzzProgress = useSharedValue(0);
  const canPrepare =
    Boolean(character) &&
    typeof profileId === 'number' &&
    typeof requestedTimerMinutes === 'number' &&
    typeof onReady === 'function';

  useEffect(() => {
    breatheProgress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    sleepTilt.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1700, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    zzzProgress.value = withRepeat(
      withTiming(1, { duration: 2100, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
    );

    return () => {
      cancelAnimation(breatheProgress);
      cancelAnimation(sleepTilt);
      cancelAnimation(zzzProgress);
    };
  }, [breatheProgress, sleepTilt, zzzProgress]);

  useEffect(() => {
    if (
      !canPrepare ||
      !character ||
      profileId == null ||
      requestedTimerMinutes == null
    ) {
      return;
    }

    let isCancelled = false;
    const attemptId = activeAttemptRef.current + 1;
    activeAttemptRef.current = attemptId;

    const prepareConversation = async () => {
      const startedAt = Date.now();

      try {
        setErrorMessage(null);
        setConversationErrorMessage(null);
        setStatusMessage('대화방을 준비하고 있어요');

        const conversation = await startConversation(
          profileId,
          {
            characterId: character.characterId,
            requestedTimerMinutes,
          },
          accessToken ?? undefined,
        );

        if (isCancelled || activeAttemptRef.current !== attemptId) {
          return;
        }

        setConversation(profileId, conversation.chatSessionId, conversation.character);
        setStatusMessage('친구와 연결하고 있어요');

        await Promise.all([
          waitForConversationSseReady({
            accessToken,
            chatSessionId: conversation.chatSessionId,
            profileId,
            setConnectionStatus,
            setConversationCharacter,
          }),
          sampleAudioReadiness(
            { startMonitoring, stopMonitoring },
            setStatusMessage,
          ),
        ]);

        if (isCancelled || activeAttemptRef.current !== attemptId) {
          return;
        }

        await waitForMinimumLoading(startedAt);

        if (!isCancelled && activeAttemptRef.current === attemptId) {
          onReady?.();
        }
      } catch (error) {
        if (isCancelled || activeAttemptRef.current !== attemptId) {
          return;
        }

        const nextErrorMessage = getPreparationErrorMessage(error);

        resetConversation();
        setConnectionStatus('error');
        setConversationErrorMessage(nextErrorMessage);
        setErrorMessage(nextErrorMessage);
      }
    };

    prepareConversation();

    return () => {
      isCancelled = true;
      stopMonitoring({ commitPendingSpeech: false }).catch(() => undefined);
    };
  }, [
    accessToken,
    canPrepare,
    character,
    onReady,
    profileId,
    requestedTimerMinutes,
    resetConversation,
    retryKey,
    setConnectionStatus,
    setConversation,
    setConversationCharacter,
    setConversationErrorMessage,
    startMonitoring,
    stopMonitoring,
  ]);

  const sleepingCharacterStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: breatheProgress.value * 8 },
      { rotate: `${-5 + sleepTilt.value * 3}deg` },
      { scaleX: 1 + breatheProgress.value * 0.025 },
      { scaleY: 1 - breatheProgress.value * 0.025 },
    ],
  }));

  return (
    <View style={styles.screen}>
      <View style={styles.glow} />
      <View style={styles.sleepStage}>
        <Animated.View style={[styles.characterWrap, sleepingCharacterStyle]}>
          <CompositedCharacterArtwork
            baseImageUrl={
              (character as CharacterDetail | null | undefined)?.baseImageUrl ??
              (character as CharacterDetail | null | undefined)?.baseImage?.imageUrl ??
              character?.characterImageUrl ??
              character?.thumbnailImageUrl
            }
            emotion={(character as CharacterDetail | null | undefined)?.defaultEmotion}
            faceAssets={(character as CharacterDetail | null | undefined)?.faceAssets}
            facePosition={(character as CharacterDetail | null | undefined)?.facePosition}
            size={CHARACTER_SIZE}
          />
          <View style={styles.sleepShadow} />
        </Animated.View>

        {ZZZ_ITEMS.map((item, index) => (
          <ZzzBubble
            delay={item.delay}
            key={item.delay}
            progress={zzzProgress}
            size={item.size}
            x={item.x}
            y={index * -8}
          />
        ))}
      </View>

      <Text style={styles.title}>친구를 깨우는 중...</Text>
      <Text style={[styles.subtitle, errorMessage && styles.errorText]}>
        {errorMessage ?? statusMessage}
      </Text>
      {errorMessage ? (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryKey((previous) => previous + 1)}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>다시 시도</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>돌아가기</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function ZzzBubble({
  delay,
  progress,
  size,
  x,
  y,
}: {
  delay: number;
  progress: SharedValue<number>;
  size: number;
  x: number;
  y: number;
}) {
  const zzzStyle = useAnimatedStyle(() => {
    const delayedProgress = ((progress.value * 2100 - delay + 2100) % 2100) / 2100;

    return {
      opacity:
        delayedProgress < 0.12
          ? delayedProgress / 0.12
          : Math.max(0, 1 - delayedProgress * 1.1),
      transform: [
        { translateX: x + delayedProgress * 34 },
        { translateY: y - delayedProgress * 104 },
        { scale: 0.65 + delayedProgress * 0.65 },
        { rotate: `${-8 + delayedProgress * 12}deg` },
      ],
    };
  });

  return (
    <Animated.Text style={[styles.zzz, { fontSize: size }, zzzStyle]}>
      Z
    </Animated.Text>
  );
}

function waitForConversationSseReady({
  accessToken,
  chatSessionId,
  profileId,
  setConnectionStatus,
  setConversationCharacter,
}: {
  accessToken: string | null;
  chatSessionId: string;
  profileId: number;
  setConnectionStatus: ConversationStoreSnapshot['setConnectionStatus'];
  setConversationCharacter: ConversationStoreSnapshot['setConversationCharacter'];
}) {
  return new Promise<void>((resolve, reject) => {
    let subscription: ConversationSubscription | null = null;
    const timeoutId = setTimeout(() => {
      subscription?.close();
      setConnectionStatus('error');
      reject(new Error('대화 연결 준비 시간이 초과되었어요.'));
    }, CONVERSATION_SSE_READY_TIMEOUT_MS);

    setConnectionStatus('connecting');
    subscription = subscribeConversation({
      accessToken,
      chatSessionId,
      profileId,
      onConversation: () => undefined,
      onEnd: () => undefined,
      onError: (error) => {
        clearTimeout(timeoutId);
        subscription?.close();
        setConnectionStatus('error');
        reject(error);
      },
      onInit: (initEvent) => {
        clearTimeout(timeoutId);

        if (initEvent.character) {
          setConversationCharacter(initEvent.character);
        }

        setConnectionStatus('connected');
        subscription?.close();
        resolve();
      },
    });
  });
}

async function sampleAudioReadiness(
  recorder: AudioReadinessRecorder,
  setStatusMessage: (message: string) => void,
) {
  setStatusMessage('마이크와 주변 소리를 확인하고 있어요');
  await recorder.startMonitoring();

  try {
    await wait(CONVERSATION_AUDIO_READY_SAMPLE_MS);
  } finally {
    await recorder.stopMonitoring({ commitPendingSpeech: false });
  }
}

function waitForMinimumLoading(startedAt: number) {
  const elapsedMs = Date.now() - startedAt;
  const remainingMs = Math.max(0, CONVERSATION_LOADING_MIN_MS - elapsedMs);

  return wait(remainingMs);
}

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

function getPreparationErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return '대화 준비 중 문제가 발생했어요. 다시 시도해 주세요.';
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },
  characterWrap: {
    alignItems: 'center',
    height: CHARACTER_SIZE,
    justifyContent: 'center',
    overflow: 'visible',
    width: CHARACTER_SIZE,
  },
  errorText: {
    color: '#FCA5A5',
    textAlign: 'center',
  },
  glow: {
    backgroundColor: 'rgba(255, 216, 77, 0.18)',
    borderRadius: 180,
    height: 360,
    position: 'absolute',
    top: '24%',
    width: 360,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#FFD84D',
    borderRadius: 999,
    minWidth: 118,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  primaryButtonText: {
    color: '#1F2937',
    fontSize: 15,
    fontWeight: '900',
  },
  screen: {
    alignItems: 'center',
    backgroundColor: '#101D33',
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 28,
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 999,
    minWidth: 104,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  sleepShadow: {
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    borderRadius: 999,
    bottom: -18,
    height: 22,
    position: 'absolute',
    width: 150,
  },
  sleepStage: {
    alignItems: 'center',
    height: 330,
    justifyContent: 'center',
    marginBottom: 28,
    overflow: 'visible',
    width: 330,
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 9,
  },
  title: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '900',
  },
  zzz: {
    color: '#FFFFFF',
    fontWeight: '900',
    left: 150,
    position: 'absolute',
    textShadowColor: 'rgba(125, 211, 252, 0.8)',
    textShadowOffset: { height: 0, width: 0 },
    textShadowRadius: 7,
    top: 86,
  },
});

export default ConversationLoadingScreen;
