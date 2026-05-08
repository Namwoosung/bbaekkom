import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, Text, TextInput, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

import { createCharacter } from '../../api/character/createCharacter';
import { createObjectCandidate } from '../../api/character/createObjectCandidate';
import { updateCharacterName } from '../../api/character/updateCharacterName';
import type { ApiResponse } from '../../api/api';
import CompositedCharacterArtwork from '../../components/character/CompositedCharacterArtwork';
import DetailHeader from '../../components/common/DetailHeader';
import { useSelectedProfile } from '../../hooks/profile/useSelectedProfile';
import { useImageUploadModalStore } from '../../store/useImageUploadModalStore';
import { useObjectPhotoStore } from '../../store/useObjectPhotoStore';
import type { CharacterPage } from '../../types/character';
import type { ScreenName } from '../../types/navigation';

const MAX_CHARACTER_NAME_LENGTH = 20;

const HARD_SHADOW_OFFSET = {
  backgroundColor: 'rgba(0, 0, 0, 0.25)',
  transform: [{ translateY: 4 }],
};

type ObjectPhotoConfirmScreenProps = {
  navigate: (screen: ScreenName) => void;
};

function ObjectPhotoConfirmScreen({ navigate }: ObjectPhotoConfirmScreenProps) {
  const [characterName, setCharacterName] = useState('');
  const requestedImageKeyRef = useRef<string | null>(null);
  const queryClient = useQueryClient();
  const openImageUploadModal = useImageUploadModalStore((state) => state.open);
  const candidate = useObjectPhotoStore((state) => state.candidate);
  const createdCharacter = useObjectPhotoStore(
    (state) => state.createdCharacter,
  );
  const selectedImage = useObjectPhotoStore((state) => state.selectedImage);
  const setCandidate = useObjectPhotoStore((state) => state.setCandidate);
  const setCreatedCharacter = useObjectPhotoStore(
    (state) => state.setCreatedCharacter,
  );
  const clearSelectedImage = useObjectPhotoStore(
    (state) => state.clearSelectedImage,
  );
  const { selectedProfileId } = useSelectedProfile();

  const candidateMutation = useMutation({
    mutationFn: () => {
      if (!selectedProfileId) {
        throw new Error('선택된 프로필이 없습니다.');
      }
      if (!selectedImage?.uri) {
        throw new Error('선택된 이미지가 없습니다.');
      }

      return createObjectCandidate({
        profileId: selectedProfileId,
        image: {
          uri: selectedImage.uri,
          fileName: selectedImage.fileName,
          type: selectedImage.type,
        },
      });
    },
    onError: (error) => {
      setCandidate(null);
      Alert.alert(
        '이미지 확인 실패',
        getApiErrorMessage(
          error,
          '이미지를 확인하지 못했습니다. 다시 시도해 주세요.',
        ),
      );
    },
    onSuccess: (data) => {
      setCandidate(data.candidate);
      setCreatedCharacter(null);
      setCharacterName('');
    },
  });

  const characterMutation = useMutation({
    mutationFn: () => {
      if (!selectedProfileId) {
        throw new Error('선택된 프로필이 없습니다.');
      }
      if (!candidate?.candidateId) {
        throw new Error('확정할 객체 후보가 없습니다.');
      }

      return createCharacter({
        profileId: selectedProfileId,
        candidateId: candidate.candidateId,
      });
    },
    onError: (error) => {
      Alert.alert(
        '캐릭터 생성 실패',
        getApiErrorMessage(
          error,
          '캐릭터를 생성하지 못했습니다. 다시 시도해 주세요.',
        ),
      );
    },
    onSuccess: (character) => {
      setCreatedCharacter(character);
      queryClient.setQueryData<CharacterPage>(
        ['characters', selectedProfileId],
        (previous) => {
          if (!previous) {
            return previous;
          }

          const nextCharacter = {
            characterId: character.characterId,
            characterImageUrl: character.characterImageUrl ?? null,
            characterName: character.characterName,
            objectName: character.objectName,
            thumbnailImageUrl: character.thumbnailImageUrl,
          };
          const content = previous.content.filter(
            (item) => item.characterId !== character.characterId,
          );

          return {
            ...previous,
            content: [nextCharacter, ...content],
            totalElements:
              content.length === previous.content.length
                ? previous.totalElements + 1
                : previous.totalElements,
          };
        },
      );
      queryClient.invalidateQueries({
        queryKey: ['recentCharacter', selectedProfileId],
      });
      queryClient.invalidateQueries({
        queryKey: ['characters', selectedProfileId],
      });
    },
  });

  const nameMutation = useMutation({
    mutationFn: () => {
      const trimmedName = characterName.trim();

      if (!selectedProfileId) {
        throw new Error('선택된 프로필이 없습니다.');
      }
      if (!createdCharacter) {
        throw new Error('이름을 설정할 캐릭터가 없습니다.');
      }
      if (!trimmedName) {
        throw new Error('캐릭터 이름을 입력해 주세요.');
      }
      if (trimmedName.length > MAX_CHARACTER_NAME_LENGTH) {
        throw new Error('캐릭터 이름은 최대 20자까지 입력할 수 있어요.');
      }

      return updateCharacterName({
        profileId: selectedProfileId,
        characterId: createdCharacter.characterId,
        characterName: trimmedName,
      });
    },
    onError: (error) => {
      Alert.alert(
        '이름 설정 실패',
        getApiErrorMessage(
          error,
          '캐릭터 이름을 저장하지 못했습니다. 다시 시도해 주세요.',
        ),
      );
    },
    onSuccess: (data) => {
      if (createdCharacter) {
        setCreatedCharacter({
          ...createdCharacter,
          characterName: data.characterName,
        });
        queryClient.setQueryData<CharacterPage>(
          ['characters', selectedProfileId],
          (previous) => {
            if (!previous) {
              return previous;
            }

            return {
              ...previous,
              content: previous.content.map((character) =>
                character.characterId === createdCharacter.characterId
                  ? { ...character, characterName: data.characterName }
                  : character,
              ),
            };
          },
        );
      }
      queryClient.invalidateQueries({
        queryKey: ['recentCharacter', selectedProfileId],
      });
      queryClient.invalidateQueries({
        queryKey: ['characters', selectedProfileId],
      });
      queryClient.invalidateQueries({
        queryKey: ['character', selectedProfileId, createdCharacter?.characterId],
      });
      clearSelectedImage();
      navigate('Home');
    },
  });

  const requestCandidate = candidateMutation.mutate;

  useEffect(() => {
    if (!selectedProfileId || !selectedImage?.uri) {
      return;
    }

    const imageKey = `${selectedProfileId}:${selectedImage.uri}`;
    if (requestedImageKeyRef.current === imageKey) {
      return;
    }

    requestedImageKeyRef.current = imageKey;
    requestCandidate();
  }, [requestCandidate, selectedImage?.uri, selectedProfileId]);

  const isCheckingCandidate = candidateMutation.isPending;
  const isCreatingCharacter = characterMutation.isPending;
  const isSavingName = nameMutation.isPending;
  const isBusy = isCheckingCandidate || isCreatingCharacter || isSavingName;
  const displayImageUri = candidate?.previewImageUrl ?? selectedImage?.uri;
  const hasCandidate = Boolean(candidate);
  const hasCreatedCharacter = Boolean(createdCharacter);
  const trimmedName = characterName.trim();
  const canSaveName =
    hasCreatedCharacter &&
    trimmedName.length > 0 &&
    trimmedName.length <= MAX_CHARACTER_NAME_LENGTH &&
    !isBusy;

  function handleConfirmPress() {
    if (!candidate || isBusy) {
      return;
    }

    characterMutation.mutate();
  }

  function handleBackHomePress() {
    clearSelectedImage();
    navigate('Home');
  }

  return (
    <View className="flex-1 bg-background-base">
      <DetailHeader title="캐릭터 생성" onBack={handleBackHomePress} />

      <View className="flex-1 bg-background-base px-6 pb-9 pt-10">
        <View className="flex-1 items-center justify-center overflow-hidden bg-background-base">
          {createdCharacter ? (
            <CompositedCharacterArtwork
              baseImageUrl={
                createdCharacter.baseImage?.imageUrl ??
                createdCharacter.characterImageUrl
              }
              faceAssets={createdCharacter.faceAssets}
              facePosition={createdCharacter.facePosition}
              size={320}
            />
          ) : displayImageUri ? (
            <Image
              accessibilityRole="image"
              className="h-full w-full rounded-2xl border-4 border-primary"
              resizeMode="cover"
              source={{ uri: displayImageUri }}
            />
          ) : (
            <View className="h-full w-full items-center justify-center">
              <Text className="font-bold text-lg text-black/50">
                선택된 사진이 없어요
              </Text>
            </View>
          )}
        </View>

        <View className="relative mt-8">
          <View
            className="absolute inset-0 rounded-2xl"
            style={HARD_SHADOW_OFFSET}
          />
          <View className="rounded-2xl bg-white px-7 pb-8 pt-9">
            <Text className="text-center font-extrabold text-lg text-black">
              {getStatusText({
                hasCandidate,
                hasCreatedCharacter,
                isCheckingCandidate,
                isCreatingCharacter,
                isSavingName,
              })}
            </Text>

            {createdCharacter ? (
              <View className="mt-5 rounded-xl bg-primary/20 px-4 py-5">
                <TextInput
                  accessibilityLabel="캐릭터 이름"
                  className="rounded-2xl border-2 border-zinc-300 bg-white px-4 py-4 text-center font-extrabold text-xl text-black"
                  editable={!isSavingName}
                  maxLength={MAX_CHARACTER_NAME_LENGTH}
                  onChangeText={setCharacterName}
                  placeholder="이름을 지어주세요"
                  placeholderTextColor="rgba(0,0,0,0.35)"
                  returnKeyType="done"
                  value={characterName}
                />
                <Text className="mt-2 text-right font-bold text-xs text-black/35">
                  {trimmedName.length}/{MAX_CHARACTER_NAME_LENGTH}
                </Text>
              </View>
            ) : null}

            <View className="mt-8 w-full items-stretch gap-5">
              {hasCreatedCharacter ? (
                <ConfirmActionButton
                  disabled={!canSaveName}
                  label={isSavingName ? '이름 저장 중...' : '이름 정하기'}
                  onPress={() => nameMutation.mutate()}
                  variant="primary"
                />
              ) : (
                <>
                  <ConfirmActionButton
                    disabled={isBusy}
                    label="다시 업로드"
                    onPress={openImageUploadModal}
                    variant="muted"
                  />
                  {hasCandidate ? (
                    <ConfirmActionButton
                      disabled={isBusy}
                      label={isCreatingCharacter ? '캐릭터 생성 중...' : '확정'}
                      onPress={handleConfirmPress}
                      variant="primary"
                    />
                  ) : (
                    <ConfirmActionButton
                      disabled={isBusy}
                      label={isCheckingCandidate ? '확인 중...' : '홈으로'}
                      onPress={handleBackHomePress}
                      variant="primary"
                    />
                  )}
                </>
              )}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function ConfirmActionButton({
  disabled = false,
  label,
  onPress,
  variant,
}: {
  disabled?: boolean;
  label: string;
  onPress: () => void;
  variant: 'muted' | 'primary';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      className="w-full self-stretch"
      disabled={disabled}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          className={`h-14 w-full items-center justify-center rounded-2xl ${
            variant === 'primary'
              ? pressed || disabled
                ? 'bg-button-yellowPressed'
                : 'bg-primary'
              : pressed || disabled
                ? 'bg-zinc-400'
                : 'bg-zinc-300'
          }`}
        >
          <Text className="font-extrabold text-lg text-black">{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

function getStatusText({
  hasCandidate,
  hasCreatedCharacter,
  isCheckingCandidate,
  isCreatingCharacter,
  isSavingName,
}: {
  hasCandidate: boolean;
  hasCreatedCharacter: boolean;
  isCheckingCandidate: boolean;
  isCreatingCharacter: boolean;
  isSavingName: boolean;
}) {
  if (isSavingName) {
    return '이름을 저장하고 있어요';
  }

  if (hasCreatedCharacter) {
    return '새 친구 이름을 지어주세요';
  }

  if (isCreatingCharacter) {
    return '캐릭터를 만들고 있어요';
  }

  if (isCheckingCandidate) {
    return '이미지에서 사물을 찾고 있어요';
  }

  if (hasCandidate) {
    return '이 이미지로 친구를 만들어볼까요?';
  }

  return '확인할 수 있는 사물을 찾지 못했어요';
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data?.message ?? fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export default ObjectPhotoConfirmScreen;
