import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { createProfile } from '../../api/profile/createProfile';
import type { ScreenName } from '../../types/navigation';
import type { CreateProfilePayload } from '../../types/profile';
import { useMemo, useState } from 'react';

type ProfileOnboardingScreenProps = {
  navigate: (screen: ScreenName) => void;
};

type GenderOption = 'MALE' | 'FEMALE' | null;

const TOTAL_STEPS = 3;

export default function ProfileOnboardingScreen({
  navigate,
}: ProfileOnboardingScreenProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [friendName, setFriendName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState<GenderOption>(null);
  const [developmentLevel, setDevelopmentLevel] = useState<number | null>(null);

  const { mutate: createProfileMutation, isPending } = useMutation({
    mutationFn: createProfile,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profiles'] });
      navigate('ProfileSelect');
    },
  });

  const canGoNextStep1 = useMemo(
    () => friendName.trim().length > 0,
    [friendName],
  );
  const canGoNextStep2 = useMemo(
    () => gender !== null && isValidBirthDate(birthDate.trim()),
    [birthDate, gender],
  );
  const canSubmit = useMemo(
    () => canGoNextStep2 && developmentLevel !== null,
    [canGoNextStep2, developmentLevel],
  );

  const goNext = () => setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
  const goPrevious = () => setStep((prev) => Math.max(1, prev - 1));

  const handleBirthDateChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    let formatted = digits;
    if (digits.length > 4)
      formatted = `${digits.slice(0, 4)}-${digits.slice(4)}`;
    if (digits.length > 6)
      formatted = `${formatted.slice(0, 7)}-${formatted.slice(7, 9)}`;
    setBirthDate(formatted);
  };

  const handleSubmit = () => {
    if (!canSubmit || isPending) return;
    const payload: CreateProfilePayload = {
      name: friendName.trim(),
      birthDate: birthDate.trim(),
      gender,
      developmentLevel,
    };
    createProfileMutation(payload);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-background-base"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
    >
      <View className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-background-yellow opacity-40" />
      <View className="absolute -right-20 top-1/4 h-48 w-48 rounded-full bg-background-blue opacity-40" />

      <View className="px-6 pb-4 pt-12">
        <ProgressBar step={step} total={TOTAL_STEPS} />
      </View>

      <ScrollView
        className="flex-1 px-6"
        contentContainerClassName="pb-10 flex-grow"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <MascotSpeechBubble step={step} name={friendName} />

        <View className="mt-8 flex-1">
          {step === 1 && (
            <View className="animate-fade-in gap-4">
              <Text className="font-extrabold text-2xl text-black">
                우리 아이의 이름(애칭)
              </Text>
              <Text className="font-regular text-base text-black/60">
                아이가 불리길 좋아하는 친근한 이름을 적어주세요.
              </Text>
              <TextInput
                autoFocus
                className="mt-2 rounded-[24px] border-2 border-primary bg-white px-6 py-5 font-bold text-xl text-black shadow-sm"
                maxLength={12}
                onChangeText={setFriendName}
                placeholder="예) 사랑이, 지민이"
                placeholderTextColor="#A1A1AA"
                value={friendName}
              />
            </View>
          )}

          {step === 2 && (
            <View className="animate-fade-in gap-8">
              <View className="gap-3">
                <Text className="font-extrabold text-2xl text-black">성별</Text>
                <View className="flex-row gap-3">
                  <SelectionCard
                    active={gender === 'FEMALE'}
                    label="여자아이 👧🏻"
                    onPress={() => setGender('FEMALE')}
                  />
                  <SelectionCard
                    active={gender === 'MALE'}
                    label="남자아이 👦🏻"
                    onPress={() => setGender('MALE')}
                  />
                </View>
              </View>

              <View className="gap-3">
                <Text className="font-extrabold text-2xl text-black">
                  생년월일
                </Text>
                <Text className="font-regular text-sm text-black/60">
                  아이의 연령에 맞는 맞춤형 대화를 준비할게요.
                </Text>
                <TextInput
                  keyboardType="number-pad"
                  className="rounded-[24px] border-2 border-transparent bg-white px-6 py-5 font-bold text-xl text-black shadow-sm focus:border-primary"
                  maxLength={10}
                  onChangeText={handleBirthDateChange}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#A1A1AA"
                  value={birthDate}
                />
              </View>
            </View>
          )}

          {step === 3 && (
            <View className="animate-fade-in gap-4">
              <Text className="font-extrabold text-2xl text-black">
                대화 수준
              </Text>
              <Text className="font-regular text-base text-black/60">
                아이의 언어 발달에 꼭 맞는 대화를 나눌 수 있어요.
              </Text>
              <View className="mt-2 gap-3">
                {DEVELOPMENT_LEVEL_OPTIONS.map((option) => (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    className={`rounded-[24px] border-2 px-5 py-4 shadow-sm ${
                      developmentLevel === option.value
                        ? 'border-primary bg-[#FFFDF0]'
                        : 'border-transparent bg-white'
                    }`}
                    onPress={() => setDevelopmentLevel(option.value)}
                  >
                    <Text
                      className={`font-bold text-lg ${
                        developmentLevel === option.value
                          ? 'text-black'
                          : 'text-black/80'
                      }`}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>

        <View className="mt-10 flex-row gap-3">
          {step > 1 ? (
            <View className="flex-1">
              <ActionButton
                label="이전"
                onPress={goPrevious}
                variant="secondary"
              />
            </View>
          ) : (
            <View className="flex-1">
              <ActionButton
                label="취소"
                onPress={() => navigate('ProfileSelect')}
                variant="secondary"
              />
            </View>
          )}

          <View className="flex-[2]">
            {step < 3 ? (
              <ActionButton
                disabled={
                  (step === 1 && !canGoNextStep1) ||
                  (step === 2 && !canGoNextStep2)
                }
                label="다음"
                onPress={goNext}
                variant="primary"
              />
            ) : (
              <ActionButton
                disabled={!canSubmit || isPending}
                label={isPending ? '생성 중...' : '시작하기'}
                onPress={handleSubmit}
                variant="primary"
              />
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ProgressBar({ step, total }: { step: number; total: number }) {
  const progress = (step / total) * 100;
  return (
    <View className="h-3 w-full overflow-hidden rounded-full bg-black/5">
      <View
        className="h-full rounded-full bg-primary"
        style={{ width: `${progress}%` }}
      />
    </View>
  );
}

function MascotSpeechBubble({ step, name }: { step: number; name: string }) {
  const messages = [
    '안녕! 난 빼꼼이야.\n우리 친구의 이름은 뭐야?',
    `우와, ${name || '친구'}! 예쁜 이름이네.\n친구에 대해 더 알려줄래?`,
    '친구가 나랑 얼마나 잘 이야기할 수 있는 지 알려줘!',
  ];

  return (
    <View className="mt-2 flex-row items-end gap-3">
      <Image
        source={require('../../assets/images/brand/appLogo.png')}
        className="h-28 w-28"
        resizeMode="contain"
      />
      <View className="relative flex-1 rounded-[24px] rounded-bl-none bg-white p-5 shadow-sm">
        <Text className="font-extrabold text-[17px] leading-7 text-black">
          {messages[step - 1]}
        </Text>
      </View>
    </View>
  );
}

function SelectionCard({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className={`flex-1 items-center justify-center rounded-[24px] border-2 py-5 shadow-sm ${
        active ? 'border-primary bg-[#FFFDF0]' : 'border-transparent bg-white'
      }`}
      onPress={onPress}
    >
      <Text
        className={`font-bold text-lg ${active ? 'text-black' : 'text-black/70'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function ActionButton({
  label,
  onPress,
  variant,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant: 'primary' | 'secondary';
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className={`items-center justify-center rounded-[28px] py-4 shadow-sm ${
        disabled
          ? 'bg-background-gray'
          : variant === 'primary'
            ? 'bg-button-yellow'
            : 'bg-white'
      }`}
      disabled={disabled}
      onPress={onPress}
    >
      <Text
        className={`font-extrabold text-xl ${
          disabled
            ? 'text-black/30'
            : variant === 'primary'
              ? 'text-black'
              : 'text-black/80'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const DEVELOPMENT_LEVEL_OPTIONS = [
  { value: 1, label: '옹알이를 하거나 한 단어를 말해요' },
  { value: 2, label: '두세 단어를 이어서 말해요' },
  { value: 3, label: '짧은 문장으로 표현할 수 있어요' },
  { value: 4, label: '긴 문장도 제법 잘 말해요' },
  { value: 5, label: '자연스럽게 대화해요' },
] as const;

function isValidBirthDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [yearText, monthText, dayText] = value.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  )
    return false;
  const candidate = new Date(year, month - 1, day);
  const isSameDate =
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day;
  if (!isSameDate) return false;
  const today = new Date();
  return (
    candidate <=
    new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
}
