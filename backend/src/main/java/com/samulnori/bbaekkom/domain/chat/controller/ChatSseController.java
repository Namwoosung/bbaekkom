package com.samulnori.bbaekkom.domain.chat.controller;

import com.samulnori.bbaekkom.domain.chat.service.ChatSseService;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/profiles/{profile_id}/chats")
@Validated
public class ChatSseController {

    private final ChatSseService chatSseService;

    @GetMapping(value = "/{chat_session_id}/subscribe", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribe(
            @AuthenticationPrincipal Long currentUserId,
            @PathVariable("profile_id") @Positive Long profileId,
            @PathVariable("chat_session_id") String chatSessionId) {

        return chatSseService.subscribe(currentUserId, profileId, chatSessionId);
    }
}
