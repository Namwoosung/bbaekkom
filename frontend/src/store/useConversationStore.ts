import { create } from 'zustand';
import type { ConversationState } from '../types/conversation';

export const useConversationStore = create<ConversationState>(set => ({
  profileId: null,
  chatSessionId: null,
  character: null,
  currentEmotion: null,
  connectionStatus: 'idle',
  messages: [],
  errorMessage: null,
  addConversationPair: (user, system) =>
    set(state => ({
      messages: [...state.messages, user, system],
      errorMessage: null,
    })),
  clearChatSessionId: () =>
    set({
      chatSessionId: null,
      profileId: null,
      character: null,
      currentEmotion: null,
    }),
  resetConversation: () =>
    set({
      profileId: null,
      chatSessionId: null,
      character: null,
      currentEmotion: null,
      connectionStatus: 'idle',
      messages: [],
      errorMessage: null,
    }),
  setConnectionStatus: connectionStatus => set({ connectionStatus }),
  setConversation: (profileId, chatSessionId, character = null) =>
    set({
      profileId,
      chatSessionId,
      character,
      currentEmotion: character?.defaultEmotion ?? null,
      connectionStatus: 'idle',
      messages: [],
      errorMessage: null,
    }),
  setConversationCharacter: character =>
    set(state => ({
      character,
      currentEmotion: state.currentEmotion ?? character?.defaultEmotion ?? null,
    })),
  setCurrentEmotion: currentEmotion => set({ currentEmotion }),
  setChatSessionId: chatSessionId => set({ chatSessionId }),
  setErrorMessage: errorMessage => set({ errorMessage }),
}));
