package com.samulnori.bbaekkom.common.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 채팅 SSE 이벤트 타입을 정의하는 Enum
 */
@Getter
@RequiredArgsConstructor
public enum ChatSseEventType {
    /** 최초 연결 시 발송되는 초기화 이벤트 */
    INIT("init"),
    /** AI 메시지 완료 등 대화 관련 이벤트 */
    CONVERSATION("conversation"),
    /** 대화 세션 종료 시 전송하는 이벤트 */
    END("end"),
    /** 오류 발생 시 발송되는 에러 이벤트 */
    ERROR("error");

    private final String value;
}
