package com.samulnori.bbaekkom.domain.chat.controller;

import com.samulnori.bbaekkom.domain.chat.service.ChatSseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * 채팅 관련 SSE 연결 전용 컨트롤러.
 */
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/chats")
public class ChatSseController {

    private final ChatSseService chatSseService;

    /**
     * 클라이언트가 채팅 세션 이벤트를 구독하기 위해 SSE 연결을 요청합니다.
     *
     * @param chatSessionId 구독할 채팅 세션의 난독화된 ID
     * @return SseEmitter
     */
    @GetMapping(value = "/{chatSessionId}/subscribe", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe(
            @PathVariable("chatSessionId") String chatSessionId) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID로 교체 필요
        Long currentUserId = 1L;

        return chatSseService.subscribe(currentUserId, chatSessionId);
    }
}
