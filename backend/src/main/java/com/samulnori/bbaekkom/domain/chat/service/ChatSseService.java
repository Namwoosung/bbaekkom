package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.enums.ChatSseEventType;
import com.samulnori.bbaekkom.common.enums.ChatSseStatus;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.common.util.SqidsUtils;
import com.samulnori.bbaekkom.domain.character.service.CharacterRenderResourceService;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatSubscribeResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatSseService {

    private final SqidsUtils sqidsUtils;
    private final OwnershipValidator ownershipValidator;
    private final CharacterRenderResourceService characterRenderResourceService;

    private final Map<Long, SseEmitter> emitters = new ConcurrentHashMap<>();

    @Transactional(readOnly = true)
    public SseEmitter subscribe(Long userId, Long profileId, String encodedSessionId) {
        Long chatSessionId = sqidsUtils.decode(encodedSessionId);
        if (chatSessionId == null) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND);
        }

        ChatSession chatSession = ownershipValidator.validateChatSessionOwnerInProfile(profileId, chatSessionId, userId);
        if (!chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_ALREADY_ENDED);
        }

        long timeoutMs = (chatSession.getRequestedTimerMinutes() + 5) * 60 * 1000L;
        SseEmitter emitter = new SseEmitter(timeoutMs);
        ChatSubscribeResponse initData = ChatSubscribeResponse.builder()
                .status(ChatSseStatus.CONNECTED)
                .chatSessionId(encodedSessionId)
                .character(characterRenderResourceService.getRenderResource(chatSession.getCharacter()))
                .build();

        emitter.onCompletion(() -> {
            log.info("SSE connection completed - chatSessionId: {}", chatSessionId);
            emitters.remove(chatSessionId, emitter);
        });
        emitter.onTimeout(() -> {
            log.info("SSE connection timed out - chatSessionId: {}", chatSessionId);
            emitters.remove(chatSessionId, emitter);
        });
        emitter.onError((e) -> {
            log.error("SSE connection error - chatSessionId: {}", chatSessionId, e);
            emitters.remove(chatSessionId, emitter);
        });

        SseEmitter oldEmitter = emitters.remove(chatSessionId);
        if (oldEmitter != null) {
            log.info("Closing previous SSE connection - chatSessionId: {}", chatSessionId);
            oldEmitter.complete();
        }
        emitters.put(chatSessionId, emitter);

        log.info("SSE connection created - chatSessionId: {}, timeout: {}ms", chatSessionId, timeoutMs);

        sendToClient(chatSessionId, ChatSseEventType.INIT, initData);

        return emitter;
    }

    public void sendToClient(Long chatSessionId, ChatSseEventType eventType, Object data) {
        SseEmitter emitter = emitters.get(chatSessionId);
        if (emitter == null) {
            return;
        }

        try {
            emitter.send(SseEmitter.event()
                    .name(eventType.getValue())
                    .data(data));
        } catch (IOException e) {
            log.error("SSE send failed - chatSessionId: {}", chatSessionId, e);
            emitters.remove(chatSessionId, emitter);
            throw new BbaekkomException(ErrorCode.SSE_SEND_ERROR);
        }
    }

    public void completeSession(Long chatSessionId) {
        SseEmitter emitter = emitters.remove(chatSessionId);
        if (emitter == null) {
            log.info("No SSE connection to close - chatSessionId: {}", chatSessionId);
            return;
        }

        ChatSubscribeResponse endData = ChatSubscribeResponse.builder()
                .status(ChatSseStatus.DISCONNECTED)
                .chatSessionId(sqidsUtils.encode(chatSessionId))
                .build();

        try {
            emitter.send(SseEmitter.event()
                    .name(ChatSseEventType.END.getValue())
                    .data(endData));
        } catch (IOException e) {
            log.warn("SSE end event send failed - chatSessionId: {}", chatSessionId, e);
        } finally {
            emitter.complete();
            log.info("SSE connection cleaned up - chatSessionId: {}", chatSessionId);
        }
    }
}
