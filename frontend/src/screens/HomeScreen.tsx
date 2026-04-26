import { Text, View } from 'react-native';
import Button from '../components/Button';
import ScreenTemplate from '../components/ScreenTemplate';
import { useAudioMonitor } from '../hooks/useAudioMonitor';

function formatDb(db: number | null): string {
  if (db === null || !Number.isFinite(db)) {
    return '--.- dB';
  }

  return `${db.toFixed(1)} dB`;
}

function HomeScreen() {
  const {
    db,
    error,
    frameCount,
    isMonitoring,
    isRecording,
    levelPercent,
    startMonitoring,
    stopMonitoring,
  } = useAudioMonitor();

  const statusLabel = isMonitoring
    ? isRecording
      ? '마이크 입력 확인 중'
      : '마이크 준비 중'
    : '대기 중';

  return (
    <ScreenTemplate
      title="Audio Monitor"
      description="마이크 입력을 캡처하고 실시간 데시벨 레벨을 확인합니다."
      accentClassName="bg-profile-blue"
    >
      <View className="gap-6">
        <View className="gap-2">
          <Text className="font-bold text-sm text-black/60">상태</Text>
          <Text className="font-extrabold text-2xl text-black">{statusLabel}</Text>
        </View>

        <View className="gap-3">
          <View className="flex-row items-end justify-between">
            <Text className="font-bold text-sm text-black/60">현재 레벨</Text>
            <Text className="font-extrabold text-4xl text-black">{formatDb(db)}</Text>
          </View>

          <View className="h-5 overflow-hidden rounded-full bg-zinc-200">
            <View
              className="h-full rounded-full bg-profile-green"
              style={{ width: `${levelPercent}%` }}
            />
          </View>
        </View>

        <View className="rounded-2xl bg-zinc-100 p-4">
          <Text className="font-bold text-sm text-black/60">프레임</Text>
          <Text className="mt-1 font-extrabold text-xl text-black">
            {frameCount.toLocaleString()}
          </Text>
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
