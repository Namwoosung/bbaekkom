package com.samulnori.bbaekkom.domain.chat.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.samulnori.bbaekkom.common.enums.ChatSseStatus;
import com.samulnori.bbaekkom.domain.character.dto.response.CharacterRenderResourceResponse;
import lombok.Builder;
import lombok.Getter;

/**
 * SSE 구독 시 초기(init) 이벤트에 담겨 전송될 응답 DTO.
 */
@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ChatSubscribeResponse {

    /** 연결 상태 */
    private final ChatSseStatus status;
    private final String chatSessionId;
    private final CharacterRenderResourceResponse character;
}
