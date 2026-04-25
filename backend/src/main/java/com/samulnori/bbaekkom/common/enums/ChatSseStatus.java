package com.samulnori.bbaekkom.common.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 채팅 SSE 통신 연결 상태를 나타내는 Enum.
 */
@Getter
@RequiredArgsConstructor
public enum ChatSseStatus {
    CONNECTED("CONNECTED"),
    DISCONNECTED("DISCONNECTED"),
    ERROR("ERROR");

    private final String value;
}
