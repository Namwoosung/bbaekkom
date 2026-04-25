package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.enums.ChatSseEventType;
import com.samulnori.bbaekkom.common.enums.ChatSseStatus;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.SqidsUtils;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatSubscribeResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 채팅 SSE 커넥션 및 이벤트 발송 관리 서비스
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatSseService {

    private final ChatSessionRepository chatSessionRepository;
    private final SqidsUtils sqidsUtils;

    // Thread-safe한 Emitter 저장소 (chatSessionId → SseEmitter)
    private final Map<Long, SseEmitter> emitters = new ConcurrentHashMap<>();

    /**
     * 클라이언트와 SSE 연결을 맺고 초기 이벤트를 발송합니다.
     *
     * @param userId           현재 로그인한 유저 ID
     * @param encodedSessionId 구독할 채팅 세션의 난독화된 ID
     * @return SseEmitter 객체
     * @throws BbaekkomException 세션이 존재하지 않을 경우 (CHAT_SESSION_NOT_FOUND)
     * @throws BbaekkomException 세션이 이미 종료된 경우 (CHAT_SESSION_ALREADY_ENDED)
     * @throws BbaekkomException 요청한 유저의 세션이 아닐 경우 (FORBIDDEN)
     */
    @Transactional(readOnly = true)
    public SseEmitter subscribe(Long userId, String encodedSessionId) {
        // 세션 ID 디코딩
        Long chatSessionId = sqidsUtils.decode(encodedSessionId);
        if (chatSessionId == null) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND);
        }

        // 세션 존재 여부 검증
        ChatSession chatSession = chatSessionRepository.findByIdWithProfile(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

        // 이미 종료된 세션 구독 불가
        if (!chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_ALREADY_ENDED);
        }

        // 소유권 검증
        Long ownerId = chatSession.getCharacter().getProfile().getUser().getId();
        if (!ownerId.equals(userId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        // SseEmitter 생성
        long timeoutMs = (chatSession.getRequestedTimerMinutes() + 5) * 60 * 1000L;
        SseEmitter emitter = new SseEmitter(timeoutMs);

        // 콜백 등록
        emitter.onCompletion(() -> {
            log.info("SSE 연결 종료 - chatSessionId: {}", chatSessionId);
            emitters.remove(chatSessionId);
        });
        emitter.onTimeout(() -> {
            log.info("SSE 연결 타임아웃 - chatSessionId: {}", chatSessionId);
            emitters.remove(chatSessionId);
        });
        emitter.onError((e) -> {
            log.error("SSE 연결 에러 - chatSessionId: {}", chatSessionId, e);
            emitters.remove(chatSessionId);
        });

        // 기존 연결 존재 시 먼저 종료 후 새 emitter를 저장
        SseEmitter oldEmitter = emitters.remove(chatSessionId);
        if (oldEmitter != null) {
            log.info("SSE 기존 연결 종료 후 재연결 - chatSessionId: {}", chatSessionId);
            oldEmitter.complete();
        }
        emitters.put(chatSessionId, emitter);

        log.info("SSE 연결 생성 - chatSessionId: {}, timeout: {}ms", chatSessionId, timeoutMs);

        // 첫 연결 시 init 이벤트 전송
        ChatSubscribeResponse initData = ChatSubscribeResponse.builder()
                .status(ChatSseStatus.CONNECTED)
                .build();

        sendToClient(chatSessionId, ChatSseEventType.INIT, initData);

        return emitter;
    }

    /**
     * 특정 세션에 연결된 클라이언트에게 이벤트를 전송합니다.
     *
     * @param chatSessionId 수신할 채팅 세션 ID
     * @param eventType     이벤트 타입
     * @param data          전송할 데이터 객체
     */
    public void sendToClient(Long chatSessionId, ChatSseEventType eventType, Object data) {
        SseEmitter emitter = emitters.get(chatSessionId);
        if (emitter != null) {
            try {
                emitter.send(SseEmitter.event()
                        .name(eventType.getValue())
                        .data(data));
            } catch (IOException e) {
                log.error("SSE 데이터 전송 실패 - chatSessionId: {}", chatSessionId, e);
                emitters.remove(chatSessionId);
                throw new BbaekkomException(ErrorCode.SSE_SEND_ERROR);
            }
        }
    }

    /**
     * 대화 세션 종료 이벤트를 전송하고 SSE 연결을 정리합니다.
     *
     * @param chatSessionId 종료된 채팅 세션 ID
     */
    public void completeSession(Long chatSessionId) {
        SseEmitter emitter = emitters.remove(chatSessionId);
        if (emitter == null) {
            log.info("SSE 종료 대상 연결 없음 - chatSessionId: {}", chatSessionId);
            return;
        }

        ChatSubscribeResponse endData = ChatSubscribeResponse.builder()
                .status(ChatSseStatus.DISCONNECTED)
                .build();

        try {
            emitter.send(SseEmitter.event()
                    .name(ChatSseEventType.END.getValue())
                    .data(endData));
        } catch (IOException e) {
            log.warn("SSE 종료 이벤트 전송 실패 - chatSessionId: {}", chatSessionId, e);
        } finally {
            emitter.complete();
            log.info("SSE 연결 정리 완료 - chatSessionId: {}", chatSessionId);
        }
    }
}
