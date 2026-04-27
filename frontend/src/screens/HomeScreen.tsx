import { Text, View } from 'react-native';
import Button from '../components/Button';
import ScreenTemplate from '../components/ScreenTemplate';
import { useVADRecorder } from '../hooks/useVADRecorder';
import type { ScreenName } from '../types/navigation';

function formatDb(db: number | null): string {
  if (db === null || !Number.isFinite(db)) {
    return '--.- dB';
  }

  return `${db.toFixed(1)} dB`;
}

function formatSeconds(durationMs: number): string {
  return `${(durationMs / 1000).toFixed(2)}s`;
}

function dbToLevelPercent(db: number | null): number {
  if (db === null || !Number.isFinite(db)) {
    return 0;
  }

  return Math.min(100, Math.max(0, ((db + 80) / 80) * 100));
}

function HomeScreen({ navigate }: { navigate: (screen: ScreenName) => void }) {
  const {
    error,
    frameCount,
    isMonitoring,
    isRecording,
    isSpeechActive,
    lastDb,
    lastUtteranceDurationMs,
    lastUtteranceSampleCount,
    speechSampleCount,
    startMonitoring,
    stopMonitoring,
    utteranceCount,
  } = useVADRecorder();

  const levelPercent = dbToLevelPercent(lastDb);
  const statusLabel = isMonitoring
    ? isSpeechActive
      ? '음성 감지 중'
      : isRecording
        ? '마이크 입력 확인 중'
        : '마이크 준비 중'
    : '대기 중';

  return (
    <ScreenTemplate
      title="VAD Recorder"
      description="마이크 입력을 감시하고 음성을 자동으로 감지해 PCM 메모리 버퍼에 보관합니다."
      accentClassName="bg-profile-blue"
    >
      <View className="gap-6">
        {/* Force connection to MyPage */}
        <View className="mb-4">
          <Button
            label="dev: mypage (강제 연결)"
            tone="yellow"
            onPress={() => navigate('Profile')}
          />
        </View>

        <View className="gap-2">
          <Text className="font-bold text-sm text-black/60">상태</Text>
          <Text className="font-extrabold text-2xl text-black">{statusLabel}</Text>
        </View>

        <View className="gap-3">
          <View className="flex-row items-end justify-between">
            <Text className="font-bold text-sm text-black/60">현재 데시벨</Text>
            <Text className="font-extrabold text-4xl text-black">
              {formatDb(lastDb)}
            </Text>
          </View>

          <View className="h-5 overflow-hidden rounded-full bg-zinc-200">
            <View
              className={`h-full rounded-full ${
                isSpeechActive ? 'bg-profile-pink' : 'bg-profile-green'
              }`}
              style={{ width: `${levelPercent}%` }}
            />
          </View>
        </View>

        <View className="gap-3">
          <View className="rounded-2xl bg-zinc-100 p-4">
            <Text className="font-bold text-sm text-black/60">현재 발화 버퍼</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">
              {speechSampleCount.toLocaleString()} samples
            </Text>
          </View>

          <View className="rounded-2xl bg-zinc-100 p-4">
            <Text className="font-bold text-sm text-black/60">마지막 발화</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">
              {lastUtteranceSampleCount.toLocaleString()} samples ·{' '}
              {formatSeconds(lastUtteranceDurationMs)}
            </Text>
          </View>

          <View className="rounded-2xl bg-zinc-100 p-4">
            <Text className="font-bold text-sm text-black/60">감지 횟수 / 프레임</Text>
            <Text className="mt-1 font-extrabold text-xl text-black">
              {utteranceCount.toLocaleString()} / {frameCount.toLocaleString()}
            </Text>
          </View>
        </View>

        {error ? (
          <View className="rounded-2xl bg-profile-pink p-4">
            <Text className="font-bold text-sm text-black">오류</Text>
            <Text className="mt-1 font-regular text-sm leading-5 text-black/70">
              {error}
            </Text>
          </View>
        ) : null}

        <Button
          label={isMonitoring ? '모니터링 중지' : '모니터링 시작'}
          tone={isMonitoring ? 'pink' : 'green'}
          onPress={() => {
            if (isMonitoring) {
              void stopMonitoring();
              return;
            }

            void startMonitoring();
          }}
        />
      </View>
    </ScreenTemplate>
  );
}

export default HomeScreen;
