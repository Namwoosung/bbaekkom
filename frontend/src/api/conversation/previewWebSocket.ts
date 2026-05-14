import { BASE_URL } from '../api';
import type { PreviewAudioChunk } from '../../hooks/useVADRecorder';

export type PreviewConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'unavailable'
  | 'closed';

export type SttPreviewEvent = {
  chatSessionId: string;
  transcript: string;
  isFinal: boolean;
  sequence: number;
  stability?: number;
  provider?: string;
};

type PreviewWebSocketParams = {
  profileId: number;
  chatSessionId: string;
  accessToken?: string | null;
  onStatusChange?: (status: PreviewConnectionStatus) => void;
  onPreview?: (event: SttPreviewEvent) => void;
};

export type PreviewWebSocketClient = {
  close: () => void;
  sendSpeechStart: () => void;
  sendAudioChunk: (chunk: PreviewAudioChunk) => void;
  sendSpeechEnd: () => void;
};

export function openConversationPreviewWebSocket({
  profileId,
  chatSessionId,
  accessToken,
  onStatusChange,
  onPreview,
}: PreviewWebSocketParams): PreviewWebSocketClient {
  let didClose = false;
  let speechStarted = false;
  let latestSequence = 0;
  const ws = new WebSocket(
    createPreviewWebSocketUrl({ accessToken, chatSessionId, profileId }),
  );

  onStatusChange?.('connecting');

  ws.onopen = () => {
    if (!didClose) {
      onStatusChange?.('connected');
    }
  };

  ws.onmessage = (event) => {
    if (didClose || typeof event.data !== 'string') {
      return;
    }

    try {
      const message = JSON.parse(event.data) as {
        type?: string;
        data?: Partial<SttPreviewEvent>;
      };

      if (message.type !== 'stt_preview') {
        return;
      }

      const sequence = Number(message.data?.sequence ?? 0);
      if (sequence < latestSequence) {
        return;
      }

      latestSequence = sequence;
      onPreview?.({
        chatSessionId,
        transcript: String(message.data?.transcript ?? ''),
        isFinal: Boolean(message.data?.isFinal ?? false),
        sequence,
        stability:
          typeof message.data?.stability === 'number'
            ? message.data.stability
            : undefined,
        provider: message.data?.provider,
      });
    } catch {
      // Preview is best-effort; malformed preview frames must not affect final STT.
    }
  };

  ws.onerror = () => {
    if (!didClose) {
      onStatusChange?.('unavailable');
    }
  };

  ws.onclose = () => {
    if (!didClose) {
      onStatusChange?.('closed');
    }
  };

  function sendJson(payload: unknown) {
    if (didClose || ws.readyState !== WebSocket.OPEN) {
      return;
    }

    ws.send(JSON.stringify(payload));
  }

  return {
    close: () => {
      didClose = true;
      onStatusChange?.('closed');
      ws.close();
    },
    sendSpeechStart: () => {
      if (speechStarted) {
        return;
      }

      speechStarted = true;
      sendJson({
        type: 'speech_start',
        data: {
          sampleRate: 16000,
          channelCount: 1,
          encoding: 'PCM16LE',
          timestamp: Date.now(),
        },
      });
    },
    sendAudioChunk: (chunk: PreviewAudioChunk) => {
      if (!speechStarted || didClose || ws.readyState !== WebSocket.OPEN) {
        return;
      }

      ws.send(base64ToArrayBuffer(chunk.pcmBase64));
    },
    sendSpeechEnd: () => {
      if (!speechStarted) {
        return;
      }

      sendJson({
        type: 'speech_end',
        data: {
          timestamp: Date.now(),
        },
      });
      speechStarted = false;
    },
  };
}

function createPreviewWebSocketUrl({
  profileId,
  chatSessionId,
  accessToken,
}: {
  profileId: number;
  chatSessionId: string;
  accessToken?: string | null;
}) {
  const baseUrl = BASE_URL ?? '';
  const wsBaseUrl = baseUrl.replace(/^http:/, 'ws:')
    .replace(/^https:/, 'wss:')
    .replace(/\/api\/v1\/?$/, '/ws/v1')
    .replace(/\/$/, '');
  const query = accessToken ? `?token=${encodeURIComponent(accessToken)}` : '';

  return `${wsBaseUrl}/profiles/${profileId}/chats/${chatSessionId}/preview${query}`;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const sanitized = base64.replace(/=+$/, '');
  const bytes: number[] = [];

  for (let index = 0; index < sanitized.length; index += 4) {
    const encoded1 = alphabet.indexOf(sanitized[index] ?? 'A');
    const encoded2 = alphabet.indexOf(sanitized[index + 1] ?? 'A');
    const encoded3 = alphabet.indexOf(sanitized[index + 2] ?? 'A');
    const encoded4 = alphabet.indexOf(sanitized[index + 3] ?? 'A');
    const triplet =
      (encoded1 << 18) | (encoded2 << 12) | (encoded3 << 6) | encoded4;

    bytes.push((triplet >> 16) & 0xff);
    if (index + 2 < sanitized.length) {
      bytes.push((triplet >> 8) & 0xff);
    }
    if (index + 3 < sanitized.length) {
      bytes.push(triplet & 0xff);
    }
  }

  return new Uint8Array(bytes).buffer;
}
