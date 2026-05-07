import EventSource, { type EventSourceEvent } from 'react-native-sse';
import { BASE_URL } from '../api';
import { refreshAuthTokens } from '../../services/tokenRefreshService';
import { useAuthStore } from '../../store/useAuthStore';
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
  let didRetryAuth = false;
  let currentEventSource: EventSource<ChatSseEventName> | null = null;

  const url = `${BASE_URL}/profiles/${profileId}/chats/${chatSessionId}/subscribe`;

  function openConnection(nextAccessToken?: string | null) {
    const eventSource = new EventSource<ChatSseEventName>(url, {
      headers: {
        ...(nextAccessToken
          ? { Authorization: `Bearer ${nextAccessToken}` }
          : {}),
        Accept: 'text/event-stream',
      },
      pollingInterval: 0,
      timeoutBeforeConnection: 0,
    });

    currentEventSource = eventSource;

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
      handleSseError(event, eventSource).catch((error) => {
        if (!didClose) {
          didClose = true;
          onError?.(
            error instanceof Error ? error : new Error('SSE connection error.'),
          );
          eventSource.close();
        }
      });
    });
  }

  async function handleSseError(
    event: EventSourceEvent<'error'>,
    eventSource: EventSource<ChatSseEventName>,
  ) {
    if (didClose || currentEventSource !== eventSource) {
      return;
    }

    if (isUnauthorizedError(event) && !didRetryAuth) {
      didRetryAuth = true;
      eventSource.removeAllEventListeners();
      eventSource.close();

      try {
        const refreshed = await refreshAuthTokens();

        if (!didClose) {
          openConnection(refreshed.accessToken);
        }
      } catch (refreshError) {
        if (!didClose) {
          didClose = true;
          onError?.(
            refreshError instanceof Error
              ? refreshError
              : new Error('SSE authentication failed.'),
          );
        }
      }
      return;
    }

    didClose = true;
    onError?.(createSseError(event));
    eventSource.close();
  }

  openConnection(useAuthStore.getState().accessToken ?? accessToken);

  return {
    close: () => {
      didClose = true;
      currentEventSource?.removeAllEventListeners();
      currentEventSource?.close();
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

function isUnauthorizedError(event: EventSourceEvent<'error'>) {
  return event.type === 'error' && event.xhrStatus === 401;
}
