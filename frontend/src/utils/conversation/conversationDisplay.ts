import type { ConversationConnectionStatus } from '../../types/conversation';

export function getVoiceButtonText(isRecording: boolean, isSending: boolean) {
  if (isSending) {
    return '음성 전송 중';
  }

  if (isRecording) {
    return '녹음 끝내기';
  }

  return '음성 녹음 시작';
}

export function getConversationStatusText(
  status: ConversationConnectionStatus,
) {
  switch (status) {
    case 'connecting':
      return 'SSE 연결 중';
    case 'connected':
      return 'SSE 연결됨';
    case 'disconnected':
      return 'SSE 연결 종료';
    case 'error':
      return 'SSE 연결 오류';
    default:
      return '대화 준비 중';
  }
}
