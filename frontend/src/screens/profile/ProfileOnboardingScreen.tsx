import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { createProfile } from '../../api/profile/createProfile';
import type { ScreenName } from '../../types/navigation';
import type { CreateProfilePayload } from '../../types/profile';

type ProfileOnboardingScreenProps = {
  navigate: (screen: ScreenName) => void;
};

type GenderOption = 'MALE' | 'FEMALE' | null;

const TOTAL_STEPS = 3;
const FIRE_MASCOT_IMAGE = require('../../assets/images/mascot/mascot-fire-wave.webp');
const ONBOARDING_BACKGROUND_IMAGE = require('../../assets/images/profile/background_on.webp');
const ONBOARDING_MASCOT_IMAGE = require('../../assets/images/mascot/fire-wave-onboarding.webp');
const STEP_ITEMS = [
  { step: 1, label: '이름 입력' },
  { step: 2, label: '정보 입력' },
  { step: 3, label: '대화 수준' },
] as const;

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
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 4)}-${digits.slice(4)}`;
    }
    if (digits.length > 6) {
      formatted = `${formatted.slice(0, 7)}-${formatted.slice(7, 9)}`;
    }
    setBirthDate(formatted);
  };

  const handleSubmit = () => {
    if (!canSubmit || isPending) {
      return;
    }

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
      <ImageBackground
        source={ONBOARDING_BACKGROUND_IMAGE}
        className="flex-1"
        resizeMode="cover"
      >
        <View className="px-5 pb-2 pt-12">
          <ProgressBar step={step} />
        </View>

        <ScrollView
          className="flex-1 px-5"
          contentContainerClassName="flex-grow pb-10"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <MascotSpeechBubble step={step} name={friendName} />

          <View className="mt-6 flex-1">
            {step === 1 && (
              <View
                className="animate-fade-in rounded-[32px] bg-white px-5 py-5"
                style={styles.softCardShadow}
              >
                <View className="mb-5 flex-row items-center">
                  <View className="mr-4 h-11 w-11 items-center justify-center rounded-full bg-[#FFF1BA]">
                    <View className="h-5 w-5 rounded-full bg-primary" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-extrabold text-xl text-black">
                      불러줄 이름
                    </Text>
                    <Text className="mt-2 font-regular text-sm leading-5 text-black/50">
                      아이가 불리길 좋아하는 친근한 이름을 적어주세요.
                    </Text>
                  </View>
                </View>

                <View className="relative">
                  <TextInput
                    autoFocus
                    className="rounded-[24px] border-2 border-primary bg-white py-4 pl-16 pr-14 font-bold text-lg text-black"
                    maxLength={12}
                    onChangeText={setFriendName}
                    placeholder="예) 사랑이, 지민이"
                    placeholderTextColor="#C7C7CC"
                    style={styles.nameInput}
                    value={friendName}
                  />
                  <Text className="absolute left-6 top-4 font-bold text-2xl text-black/20">
                    :)
                  </Text>
                  <Text className="absolute right-6 top-4 font-extrabold text-2xl text-primary">
                    *
                  </Text>
                </View>

                <View className="mt-5 flex-row items-center rounded-[28px] bg-[#FFF7DE] px-5 py-4">
                  <View className="mr-4 h-14 w-14 items-center justify-center rounded-full bg-primary">
                    <View className="h-7 w-7 rounded-full bg-white/90" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-sm leading-5 text-black">
                      아이만의 특별한 별명이나 애칭도 좋아요!
                    </Text>
                    <Text className="mt-1 font-regular text-xs leading-4 text-black/45">
                      예) 콩콩이, 햇님, 뽀뽀이
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {step === 2 && (
              <View className="animate-fade-in gap-8">
                <View className="gap-3">
                  <Text className="font-extrabold text-2xl text-black">
                    성별
                  </Text>
                  <View className="flex-row gap-3">
                    <SelectionCard
                      active={gender === 'FEMALE'}
                      label="여자아이"
                      onPress={() => setGender('FEMALE')}
                    />
                    <SelectionCard
                      active={gender === 'MALE'}
                      label="남자아이"
                      onPress={() => setGender('MALE')}
                    />
                  </View>
                </View>

                <View className="gap-3">
                  <Text className="font-extrabold text-2xl text-black">
                    생년월일
                  </Text>
                  <Text className="font-regular text-sm text-black/60">
                    아이의 연령에 맞는 대화를 준비할게요.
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
                  아이가 지금 어느 정도 이야기할 수 있는지 알려주세요.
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

          <View className="mt-8 flex-row gap-3">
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
      </ImageBackground>
    </KeyboardAvoidingView>
  );
}

function ProgressBar({ step }: { step: number }) {
  const activeIndex = Math.max(0, Math.min(step - 1, STEP_ITEMS.length - 1));
  const activeLineWidth: `${number}%` =
    activeIndex === 0
      ? '9%'
      : `${(activeIndex / (STEP_ITEMS.length - 1)) * 100}%`;

  return (
    <View className="rounded-3xl bg-white px-5 py-2" style={styles.stepCard}>
      <View className="relative mx-4 justify-center" style={styles.stepTrack}>
        <View style={styles.stepDottedLine} />
        <View
          className="absolute left-0 rounded-full bg-primary"
          style={[styles.stepActiveLine, { width: activeLineWidth }]}
        />

        <View className="flex-row items-center justify-between">
          {STEP_ITEMS.map((item, index) => {
            const isActive = index === activeIndex;
            const isDone = index < activeIndex;

            return (
              <View key={item.step} className="items-center">
                {isActive ? (
                  <Image
                    source={FIRE_MASCOT_IMAGE}
                    style={styles.stepMascot}
                    resizeMode="contain"
                  />
                ) : null}
                <View
                  className="items-center justify-center rounded-full"
                  style={[
                    styles.stepCircle,
                    isActive || isDone
                      ? styles.activeStepCircle
                      : styles.inactiveStepCircle,
                  ]}
                >
                  <Text
                    className={`font-extrabold text-sm ${
                      isActive || isDone ? 'text-white' : 'text-black/35'
                    }`}
                  >
                    {item.step}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View className="flex-row justify-between">
        {STEP_ITEMS.map((item, index) => {
          const isActive = index === activeIndex;

          return (
            <Text
              key={item.step}
              className={`w-20 text-center font-extrabold text-xs ${
                isActive ? 'text-primary' : 'text-black/35'
              }`}
            >
              {item.label}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

function MascotSpeechBubble({ step, name }: { step: number; name: string }) {
  const messages = [
    <>
      안녕! 난 <Text className="text-[#168FEF]">빼꼼이</Text>야.{'\n'}
      우리 친구의 이름은 뭐야?
    </>,
    <>
      좋아, {name || '친구'}! 예쁜 이름이네.{'\n'}
      친구에 대해 더 알려줄래?
    </>,
    <>
      친구가 지금 얼마나 이야기할 수 있는지{'\n'}
      알려줘!
    </>,
  ];

  return (
    <View className="mt-0">
      <Image
        source={ONBOARDING_MASCOT_IMAGE}
        style={styles.speechMascot}
        resizeMode="contain"
      />
      <View
        className="relative rounded-3xl bg-white px-6 pb-5 pt-10"
        style={styles.speechCard}
      >
        <Text className="font-extrabold text-lg leading-8 text-black">
          {messages[step - 1]}
        </Text>
        <View className="absolute -bottom-4 right-12 h-10 w-10 rotate-45 bg-white" />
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
  { value: 1, label: '단어나 쉬운 문장을 말해요' },
  { value: 2, label: '짧은 문장을 이어서 말해요' },
  { value: 3, label: '지금 문장으로 표현할 수 있어요' },
  { value: 4, label: '긴 문장도 제법 잘 말해요' },
  { value: 5, label: '자연스럽게 대화해요' },
] as const;

const styles = StyleSheet.create({
  activeStepCircle: {
    backgroundColor: '#F8D33A',
    borderColor: '#F8D33A',
    borderWidth: 2,
    elevation: 4,
    shadowColor: '#F6C728',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  inactiveStepCircle: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D6D6D6',
    borderWidth: 2,
  },
  nameInput: {
    elevation: 2,
    shadowColor: '#F6C728',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  softCardShadow: {
    elevation: 4,
    shadowColor: '#E6D098',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
  },
  speechCard: {
    elevation: 4,
    shadowColor: '#E6D098',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
  },
  speechMascot: {
    height: 92,
    marginBottom: -30,
    marginLeft: 64,
    width: 92,
    zIndex: 10,
  },
  stepActiveLine: {
    height: 2,
    top: 11,
  },
  stepCard: {
    elevation: 4,
    shadowColor: '#E6D098',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
  },
  stepCircle: {
    borderRadius: 12,
    height: 24,
    width: 24,
  },
  stepDottedLine: {
    borderColor: '#E5E5E5',
    borderStyle: 'dotted',
    borderTopWidth: 2,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 11,
  },
  stepMascot: {
    height: 34,
    position: 'absolute',
    top: -25,
    width: 34,
  },
  stepTrack: {
    height: 24,
  },
});

function isValidBirthDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [yearText, monthText, dayText] = value.split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return false;
  }

  const candidate = new Date(year, month - 1, day);
  const isSameDate =
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day;

  if (!isSameDate) {
    return false;
  }

  const today = new Date();
  return (
    candidate <=
    new Date(today.getFullYear(), today.getMonth(), today.getDate())
  );
}
