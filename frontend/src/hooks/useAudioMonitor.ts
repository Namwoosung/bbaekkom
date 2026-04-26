import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  VoiceProcessor,
  type VoiceProcessorErrorListener,
  type VoiceProcessorFrameListener,
} from '@picovoice/react-native-voice-processor';

type AudioMonitorState = {
  db: number | null;
  frameCount: number;
  isMonitoring: boolean;
  isRecording: boolean;
  levelPercent: number;
  error: string | null;
  startMonitoring: () => Promise<void>;
  stopMonitoring: () => Promise<void>;
};

const SAMPLE_RATE = 16000;
const FRAME_LENGTH = 512;
const UI_UPDATE_INTERVAL_MS = 120;
const MIN_DB = -80;
const MAX_DB = 0;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return '오디오 입력을 처리하는 중 문제가 발생했습니다.';
}

function calculateRmsDb(frame: readonly number[]): number {
  if (frame.length === 0) {
    return MIN_DB;
  }

  const sumSquares = frame.reduce((sum, sample) => {
    const normalizedSample = sample / 32768;
    return sum + normalizedSample * normalizedSample;
  }, 0);
  const rms = Math.sqrt(sumSquares / frame.length);

  return 20 * Math.log10(Math.max(rms, 1e-8));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function dbToLevelPercent(db: number | null): number {
  if (db === null || !Number.isFinite(db)) {
    return 0;
  }

  return clamp(((db - MIN_DB) / (MAX_DB - MIN_DB)) * 100, 0, 100);
}

export function useAudioMonitor(): AudioMonitorState {
  const [db, setDb] = useState<number | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const voiceProcessorRef = useRef(VoiceProcessor.instance);
  const frameCountRef = useRef(0);
  const frameListenerRef = useRef<VoiceProcessorFrameListener | null>(null);
  const errorListenerRef = useRef<VoiceProcessorErrorListener | null>(null);
  const isMountedRef = useRef(true);
  const isMonitoringRef = useRef(false);
  const lastUiUpdateRef = useRef(0);

  const removeListeners = useCallback(() => {
    const voiceProcessor = voiceProcessorRef.current;

    if (frameListenerRef.current) {
      voiceProcessor.removeFrameListener(frameListenerRef.current);
      frameListenerRef.current = null;
    }

    if (errorListenerRef.current) {
      voiceProcessor.removeErrorListener(errorListenerRef.current);
      errorListenerRef.current = null;
    }
  }, []);

  const handleFrame = useCallback((frame: number[]) => {
    if (!isMonitoringRef.current) {
      return;
    }

    frameCountRef.current += 1;

    const now = Date.now();
    if (now - lastUiUpdateRef.current < UI_UPDATE_INTERVAL_MS) {
      return;
    }

    lastUiUpdateRef.current = now;
    const nextDb = calculateRmsDb(frame);

    if (isMountedRef.current) {
      setDb(nextDb);
      setFrameCount(frameCountRef.current);
    }
  }, []);

  const startMonitoring = useCallback(async () => {
    if (isMonitoringRef.current) {
      return;
    }

    const voiceProcessor = voiceProcessorRef.current;
    const hasPermission = await voiceProcessor.hasRecordAudioPermission();

    if (!hasPermission) {
      if (isMountedRef.current) {
        setError('마이크 권한이 필요합니다.');
      }
      return;
    }

    removeListeners();
    frameCountRef.current = 0;
    lastUiUpdateRef.current = 0;

    frameListenerRef.current = handleFrame;
    errorListenerRef.current = voiceError => {
      if (isMountedRef.current) {
        setError(getErrorMessage(voiceError));
      }
    };

    voiceProcessor.addFrameListener(frameListenerRef.current);
    voiceProcessor.addErrorListener(errorListenerRef.current);

    try {
      isMonitoringRef.current = true;
      await voiceProcessor.start(FRAME_LENGTH, SAMPLE_RATE);

      if (isMountedRef.current) {
        setDb(null);
        setError(null);
        setFrameCount(0);
        setIsMonitoring(true);
        setIsRecording(true);
      }
    } catch (startError) {
      isMonitoringRef.current = false;
      removeListeners();

      if (isMountedRef.current) {
        setIsMonitoring(false);
        setIsRecording(false);
        setError(getErrorMessage(startError));
      }
    }
  }, [handleFrame, removeListeners]);

  const stopMonitoring = useCallback(async () => {
    isMonitoringRef.current = false;
    removeListeners();

    try {
      if (await voiceProcessorRef.current.isRecording()) {
        await voiceProcessorRef.current.stop();
      }
    } catch (stopError) {
      if (isMountedRef.current) {
        setError(getErrorMessage(stopError));
      }
    } finally {
      if (isMountedRef.current) {
        setIsMonitoring(false);
        setIsRecording(false);
      }
    }
  }, [removeListeners]);

  useEffect(() => {
    const voiceProcessor = voiceProcessorRef.current;

    return () => {
      isMountedRef.current = false;
      isMonitoringRef.current = false;
      removeListeners();
      void voiceProcessor.stop().catch(() => undefined);
    };
  }, [removeListeners]);

  const levelPercent = useMemo(() => dbToLevelPercent(db), [db]);

  return {
    db,
    frameCount,
    isMonitoring,
    isRecording,
    levelPercent,
    error,
    startMonitoring,
    stopMonitoring,
  };
}
