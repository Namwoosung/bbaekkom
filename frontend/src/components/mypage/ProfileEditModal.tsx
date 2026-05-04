import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import Button from '../Button';
import type {
  EditableProfileGender,
  ProfileEditModalProps,
  ProfileEditSelectionCardProps,
  UpdateProfileRequest,
} from '../../types/mypage';

function ProfileEditModal({
  visible,
  profile,
  isSaving,
  errorMessage: profileErrorMessage,
  onClose,
  onSubmit,
}: ProfileEditModalProps) {
  const [name, setName] = useState(profile.name);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [gender, setGender] = useState<EditableProfileGender>(profile.gender);
  const [developmentLevel, setDevelopmentLevel] = useState<number | null>(
    profile.developmentLevel,
  );
  const [validationErrorMessage, setValidationErrorMessage] = useState<
    string | null
  >(null);
  const errorMessage = validationErrorMessage ?? profileErrorMessage;

  useEffect(() => {
    if (!visible) {
      return;
    }

    setName(profile.name);
    setBirthDate(profile.birthDate);
    setGender(profile.gender);
    setDevelopmentLevel(profile.developmentLevel);
    setValidationErrorMessage(null);
  }, [profile, visible]);

  const canSubmit = useMemo(
    () =>
      name.trim().length > 0 &&
      isValidBirthDate(birthDate.trim()) &&
      gender !== null &&
      developmentLevel !== null,
    [birthDate, developmentLevel, gender, name],
  );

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

  const handleSubmit = async () => {
    if (!canSubmit || isSaving || gender === null || developmentLevel === null) {
      setValidationErrorMessage('프로필 정보를 다시 확인해주세요.');
      return;
    }

    const nextName = name.trim();
    const nextBirthDate = birthDate.trim();
    const payload: UpdateProfileRequest = {};

    if (nextName !== profile.name) {
      payload.name = nextName;
    }

    if (nextBirthDate !== profile.birthDate) {
      payload.birthDate = nextBirthDate;
    }

    if (gender !== profile.gender) {
      payload.gender = gender;
    }

    if (developmentLevel !== profile.developmentLevel) {
      payload.developmentLevel = developmentLevel;
    }

    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }

    setValidationErrorMessage(null);
    await onSubmit(payload);
  };

  return (
    <Modal onRequestClose={onClose} transparent visible={visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 justify-end bg-black/40"
      >
        <Pressable className="flex-1" onPress={onClose} />

        <View className="max-h-[88%] rounded-t-[40px] bg-background-base px-6 pb-10 pt-4 shadow-2xl">
          <View className="mb-6 items-center">
            <View className="h-1.5 w-12 rounded-full bg-zinc-200" />
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View className="rounded-[32px] border border-black/5 bg-white p-6 shadow-sm">
              <View className="mb-6 flex-row items-start justify-between">
                <View>
                  <Text className="font-extrabold text-2xl text-black">
                    프로필 수정
                  </Text>
                  <Text className="mt-1 font-bold text-base text-black/50">
                    아이 정보를 수정할 수 있어요.
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel="프로필 수정 닫기"
                  accessibilityRole="button"
                  className="h-10 w-10 items-center justify-center rounded-full bg-background-base"
                  onPress={onClose}
                >
                  <Text className="font-bold text-xl text-black/40">×</Text>
                </Pressable>
              </View>

              <View className="gap-5">
                <View className="gap-2">
                  <Text className="font-extrabold text-base text-black">
                    이름
                  </Text>
                  <TextInput
                    className="rounded-[24px] border-2 border-transparent bg-background-base px-5 py-4 font-bold text-lg text-black focus:border-primary"
                    maxLength={20}
                    onChangeText={setName}
                    placeholder="아이 이름"
                    placeholderTextColor="#A1A1AA"
                    value={name}
                  />
                </View>

                <View className="gap-2">
                  <Text className="font-extrabold text-base text-black">
                    생년월일
                  </Text>
                  <TextInput
                    className="rounded-[24px] border-2 border-transparent bg-background-base px-5 py-4 font-bold text-lg text-black focus:border-primary"
                    keyboardType="number-pad"
                    maxLength={10}
                    onChangeText={handleBirthDateChange}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#A1A1AA"
                    value={birthDate}
                  />
                </View>

                <View className="gap-2">
                  <Text className="font-extrabold text-base text-black">
                    성별
                  </Text>
                  <View className="flex-row gap-3">
                    <SelectionCard
                      active={gender === 'FEMALE'}
                      label="여아"
                      onPress={() => setGender('FEMALE')}
                    />
                    <SelectionCard
                      active={gender === 'MALE'}
                      label="남아"
                      onPress={() => setGender('MALE')}
                    />
                  </View>
                </View>

                <View className="gap-2">
                  <Text className="font-extrabold text-base text-black">
                    발달 수준
                  </Text>
                  <View className="gap-2">
                    {DEVELOPMENT_LEVEL_OPTIONS.map((option) => (
                      <Pressable
                        key={option.value}
                        accessibilityRole="button"
                        className={`rounded-[24px] border-2 px-5 py-4 shadow-sm ${
                          developmentLevel === option.value
                            ? 'border-primary bg-[#FFFDF0]'
                            : 'border-transparent bg-background-base'
                        }`}
                        onPress={() => setDevelopmentLevel(option.value)}
                      >
                        <Text className="font-bold text-base text-black/80">
                          {option.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>

              {errorMessage ? (
                <Text className="mt-4 text-center font-bold text-sm text-error">
                  {errorMessage}
                </Text>
              ) : null}

              <View className="mt-8">
                <Button
                  disabled={!canSubmit || isSaving}
                  label={isSaving ? '저장 중...' : '저장하기'}
                  onPress={handleSubmit}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function SelectionCard({
  label,
  active,
  onPress,
}: ProfileEditSelectionCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className={`flex-1 items-center justify-center rounded-[24px] border-2 py-4 shadow-sm ${
        active ? 'border-primary bg-[#FFFDF0]' : 'border-transparent bg-background-base'
      }`}
      onPress={onPress}
    >
      <Text className="font-bold text-base text-black/80">{label}</Text>
    </Pressable>
  );
}

const DEVELOPMENT_LEVEL_OPTIONS = [
  { value: 1, label: '단어를 조금씩 말해요' },
  { value: 2, label: '두세 단어를 이어서 말해요' },
  { value: 3, label: '짧은 문장으로 표현할 수 있어요' },
  { value: 4, label: '긴 문장으로 제법 잘 말해요' },
  { value: 5, label: '자연스럽게 대화할 수 있어요' },
] as const;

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

export default ProfileEditModal;
