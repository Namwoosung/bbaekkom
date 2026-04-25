package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.samulnori.bbaekkom.common.enums.ChatSseStatus;
import lombok.Builder;
import lombok.Getter;

/**
 * SSE 구독 시 초기(init) 이벤트에 담겨 전송될 응답 DTO.
 */
@Getter
@Builder
public class ChatSubscribeResponse {

    /** 연결 상태 */
    private final ChatSseStatus status;
}
