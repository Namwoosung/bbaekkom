package com.samulnori.bbaekkom.common.exception;

import lombok.Getter;

/**
 * 애플리케이션 전역 커스텀 비즈니스 예외 기반 클래스.
 * 모든 도메인별 커스텀 예외는 이 클래스를 상속받아 구현합니다.
 */
@Getter
public class BbaekkomException extends RuntimeException {

    /** 에러 코드 (HTTP 상태 및 메시지 포함) */
    private final ErrorCode errorCode;

    /**
     * @param errorCode 발생한 예외에 대응하는 에러 코드
     */
    public BbaekkomException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }
}
