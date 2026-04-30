import { Pressable, Text, TextInput, View } from 'react-native';

import type { HiddenPrompt } from '../../types/character';

function HiddenPromptSection({
  canAddPrompt,
  editingPrompt,
  errorMessage,
  hiddenPromptLimit,
  hiddenPromptMaxLength,
  isActionPending,
  isEditorVisible,
  isLoading,
  isSaving,
  onCancelEdit,
  onChangeDraft,
  onDeletePrompt,
  onEditPrompt,
  onNewPromptPress,
  onSavePrompt,
  promptDraft,
  promptErrorMessage,
  prompts,
  promptsError,
}: {
  canAddPrompt: boolean;
  editingPrompt: HiddenPrompt | null;
  errorMessage: string;
  hiddenPromptLimit: number;
  hiddenPromptMaxLength: number;
  isActionPending: boolean;
  isEditorVisible: boolean;
  isLoading: boolean;
  isSaving: boolean;
  onCancelEdit: () => void;
  onChangeDraft: (draft: string) => void;
  onDeletePrompt: (promptId: number) => void;
  onEditPrompt: (prompt: HiddenPrompt) => void;
  onNewPromptPress: () => void;
  onSavePrompt: () => void;
  promptDraft: string;
  promptErrorMessage: string;
  prompts: HiddenPrompt[];
  promptsError: boolean;
}) {
  return (
    <View className="mt-5 rounded-3xl bg-background-base px-5 py-5">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="font-extrabold text-base text-black">비밀 규칙</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          className={`rounded-full px-4 py-2 ${
            canAddPrompt ? 'bg-profile-yellow' : 'bg-background-gray'
          }`}
          disabled={!canAddPrompt || isActionPending || isEditorVisible}
          onPress={onNewPromptPress}
        >
          <Text className="font-extrabold text-xs text-black">
            {canAddPrompt
              ? `${prompts.length}/${hiddenPromptLimit} 추가`
              : '10개 완료'}
          </Text>
        </Pressable>
      </View>

      {errorMessage ? (
        <Text className="mt-3 font-bold text-xs text-error">
          {errorMessage}
        </Text>
      ) : null}

      {isEditorVisible ? (
        <View className="mt-4 rounded-3xl bg-white px-4 py-4">
          <Text className="font-extrabold text-sm text-black">
            {editingPrompt ? '규칙 고치기' : '새 규칙'}
          </Text>
          <TextInput
            className="mt-3 min-h-28 rounded-3xl bg-background-base px-4 py-4 font-regular text-sm leading-5 text-black"
            maxLength={hiddenPromptMaxLength}
            multiline
            onChangeText={onChangeDraft}
            placeholder="예: 물건을 던지지 않고 소중히 다루도록 알려주세요."
            placeholderTextColor="#9CA3AF"
            textAlignVertical="top"
            value={promptDraft}
          />
          <View className="mt-2 flex-row items-center justify-between">
            <Text className="font-bold text-xs text-error">
              {promptErrorMessage}
            </Text>
            <Text className="font-bold text-xs text-black/40">
              {promptDraft.length}/{hiddenPromptMaxLength}
            </Text>
          </View>
          <View className="mt-4 flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              className="flex-1 rounded-2xl bg-background-gray py-3"
              disabled={isSaving}
              onPress={onCancelEdit}
            >
              <Text className="text-center font-extrabold text-sm text-black/60">
                취소
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              className="flex-1 rounded-2xl bg-profile-yellow py-3"
              disabled={isSaving || promptDraft.trim().length === 0}
              onPress={onSavePrompt}
            >
              <Text className="text-center font-extrabold text-sm text-black">
                {isSaving ? '저장 중' : '저장'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {isLoading ? (
        <Text className="mt-4 text-center font-bold text-sm text-black/40">
          비밀 규칙을 불러오는 중이에요.
        </Text>
      ) : promptsError ? (
        <Text className="mt-4 text-center font-bold text-sm text-error">
          비밀 규칙을 불러오지 못했어요.
        </Text>
      ) : prompts.length > 0 ? (
        <View className="mt-4 gap-3">
          {prompts.map((prompt) => (
            <View
              key={prompt.hiddenPromptId}
              className="rounded-3xl bg-white px-4 py-4"
            >
              <Text className="font-regular text-sm leading-5 text-black/75">
                {prompt.prompt}
              </Text>
              <View className="mt-3 flex-row justify-end gap-2">
                <Pressable
                  accessibilityRole="button"
                  className="rounded-full bg-background-base px-4 py-2"
                  disabled={isActionPending || isEditorVisible}
                  onPress={() => onEditPrompt(prompt)}
                >
                  <Text className="font-extrabold text-xs text-black/60">
                    고치기
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  className="rounded-full bg-background-base px-4 py-2"
                  disabled={isActionPending || isEditorVisible}
                  onPress={() => onDeletePrompt(prompt.hiddenPromptId)}
                >
                  <Text className="font-extrabold text-xs text-error">
                    지우기
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          className="mt-4 rounded-3xl bg-white px-5 py-5"
          disabled={isActionPending || isEditorVisible}
          onPress={onNewPromptPress}
        >
          <Text className="text-center font-bold text-sm text-black/40">
            아직 비밀 규칙이 없어요.
          </Text>
          <Text className="mt-1 text-center font-extrabold text-sm text-primary">
            첫 규칙 만들기
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export default HiddenPromptSection;
