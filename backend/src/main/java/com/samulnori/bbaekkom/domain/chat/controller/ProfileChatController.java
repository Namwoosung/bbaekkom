package com.samulnori.bbaekkom.domain.chat.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatMessageListResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatRecentTimerResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatReportDetailResponse;
import com.samulnori.bbaekkom.domain.chat.service.ChatService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/profiles/{profile_id}/chats")
@Validated
public class ProfileChatController {

    private static final int DEFAULT_MESSAGE_PAGE_SIZE = 20;
    private static final int MAX_MESSAGE_PAGE_SIZE = 50;

    private final ChatService chatService;

    @GetMapping("/recent-timer")
    public ResponseEntity<ApiResponse<ChatRecentTimerResponse>> getRecentTimer(
            @PathVariable("profile_id") @Positive Long profileId) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID로 교체 필요
        Long currentUserId = 1L;

        ChatRecentTimerResponse response = chatService.getRecentTimer(currentUserId, profileId);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "최근 이용 제한 시간 조회 성공",
                        response));
    }

    @GetMapping("/{chat_session_id}/messages")
    public ResponseEntity<ApiResponse<ChatMessageListResponse>> getChatMessages(
            @AuthenticationPrincipal Long currentUserId,
            @PathVariable("profile_id") @Positive Long profileId,
            @PathVariable("chat_session_id") String chatSessionId,
            @RequestParam(name = "cursor", required = false) @Positive Long cursor,
            @RequestParam(name = "size", defaultValue = "" + DEFAULT_MESSAGE_PAGE_SIZE)
            @Min(1) @Max(MAX_MESSAGE_PAGE_SIZE) int size) {

        ChatMessageListResponse response = chatService.getChatMessages(
                currentUserId,
                profileId,
                chatSessionId,
                cursor,
                size);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "대화 메시지 조회 성공",
                        response));
    }

    @GetMapping("/{chat_session_id}/report")
    public ResponseEntity<ApiResponse<ChatReportDetailResponse>> getChatReportDetail(
            @AuthenticationPrincipal Long currentUserId,
            @PathVariable("profile_id") @Positive Long profileId,
            @PathVariable("chat_session_id") String chatSessionId) {

        ChatReportDetailResponse response = chatService.getChatReportDetail(
                currentUserId,
                profileId,
                chatSessionId);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "대화 리포트 상세 조회 성공",
                        response));
    }
}
