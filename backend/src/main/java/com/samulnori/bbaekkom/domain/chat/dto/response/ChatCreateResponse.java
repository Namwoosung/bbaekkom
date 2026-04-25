package com.samulnori.bbaekkom.domain.chat.dto.response;

import lombok.Builder;
import lombok.Getter;


@Getter
@Builder
public class ChatCreateResponse {

    private final String chatSessionId;
}
