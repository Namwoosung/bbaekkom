import { create } from 'zustand';

type ConversationState = {
  chatSessionId: string | null;
  clearChatSessionId: () => void;
  setChatSessionId: (chatSessionId: string) => void;
};

export const useConversationStore = create<ConversationState>(set => ({
  chatSessionId: null,
  clearChatSessionId: () => set({ chatSessionId: null }),
  setChatSessionId: chatSessionId => set({ chatSessionId }),
}));
