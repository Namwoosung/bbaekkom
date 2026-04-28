package com.samulnori.bbaekkom.domain.chat.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.chat.dto.request.ChatCreateRequest;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatCreateResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatEndResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatMessageListResponse;
import com.samulnori.bbaekkom.domain.chat.service.ChatService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/chats")
@Validated
public class ChatController {

    private static final int DEFAULT_MESSAGE_PAGE_SIZE = 20;
    private static final int MAX_MESSAGE_PAGE_SIZE = 50;

    private final ChatService chatService;

    @PostMapping
    public ResponseEntity<ApiResponse<ChatCreateResponse>> createChatSession(
            @RequestBody ChatCreateRequest request) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID로 교체 필요
        Long currentUserId = 1L;

        ChatCreateResponse response = chatService.createChatSession(currentUserId, request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        HttpStatus.CREATED.value(),
                        "대화세션 생성 성공",
                        response));
    }

    @GetMapping("/{chatSessionId}/messages")
    public ResponseEntity<ApiResponse<ChatMessageListResponse>> getChatMessages(
            @AuthenticationPrincipal Long currentUserId,
            @PathVariable("chatSessionId") String chatSessionId,
            @RequestParam(name = "cursor", required = false) @Positive Long cursor,
            @RequestParam(name = "size", defaultValue = "" + DEFAULT_MESSAGE_PAGE_SIZE)
            @Min(1) @Max(MAX_MESSAGE_PAGE_SIZE) int size) {

        ChatMessageListResponse response = chatService.getChatMessages(currentUserId, chatSessionId, cursor, size);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "대화 메시지 조회 성공",
                        response));
    }

    @PostMapping(value = "/{chatSessionId}/messages", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Void>> receiveVoiceMessage(
            @PathVariable("chatSessionId") String chatSessionId,
            @RequestParam("audio") MultipartFile audio,
            @RequestParam("isInterrupted") Boolean isInterrupted) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID로 교체 필요
        Long currentUserId = 1L;

        chatService.receiveVoiceMessage(currentUserId, chatSessionId, audio, isInterrupted);

        return ResponseEntity
                .status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success(
                        HttpStatus.ACCEPTED.value(),
                        "음성 데이터 접수 완료"));
    }

    @PatchMapping("/{chatSessionId}")
    public ResponseEntity<ApiResponse<ChatEndResponse>> endChatSession(
            @PathVariable("chatSessionId") String chatSessionId) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID로 교체 필요
        Long currentUserId = 1L;

        ChatEndResponse response = chatService.endChatSession(currentUserId, chatSessionId);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "대화 세션 종료 성공",
                        response));
    }
}
