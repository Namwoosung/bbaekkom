import EventSource, { type EventSourceEvent } from 'react-native-sse';
import { BASE_URL } from '../api';
import type {
  ChatConversationEvent,
  ChatSseEventName,
  ChatSseEndEvent,
  ChatSseInitEvent,
  ConversationSubscription,
  SubscribeConversationParams,
} from '../../types/conversation';

export function subscribeConversation({
  profileId,
  chatSessionId,
  accessToken,
  onInit,
  onConversation,
  onEnd,
  onError,
}: SubscribeConversationParams): ConversationSubscription {
  let didClose = false;

  const url = `${BASE_URL}/profiles/${profileId}/chats/${chatSessionId}/subscribe`;
  const eventSource = new EventSource<ChatSseEventName>(url, {
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      Accept: 'text/event-stream',
    },
    pollingInterval: 0,
    timeoutBeforeConnection: 0,
  });

  eventSource.addEventListener('init', (event) => {
    handleEventData<ChatSseInitEvent>(event, onInit, onError);
  });

  eventSource.addEventListener('conversation', (event) => {
    handleEventData<ChatConversationEvent>(event, onConversation, onError);
  });

  eventSource.addEventListener('end', (event) => {
    handleEventData<ChatSseEndEvent>(event, onEnd, onError);
    didClose = true;
    eventSource.close();
  });

  eventSource.addEventListener('error', (event) => {
    if (!didClose) {
      onError?.(createSseError(event));
      didClose = true;
      eventSource.close();
    }
  });

  return {
    close: () => {
      didClose = true;
      eventSource.removeAllEventListeners();
      eventSource.close();
    },
  };
}

function handleEventData<T>(
  event: EventSourceEvent<ChatSseEventName>,
  handler?: (data: T) => void,
  onError?: (error: Error) => void,
) {
  if (!handler || !event.data) {
    return;
  }

  try {
    handler(JSON.parse(event.data) as T);
  } catch {
    onError?.(new Error('Failed to parse SSE event data.'));
  }
}

function createSseError(event: EventSourceEvent<'error'>) {
  if (event.type === 'timeout') {
    return new Error('SSE connection timed out.');
  }

  return new Error(event.message || 'SSE connection error.');
}
