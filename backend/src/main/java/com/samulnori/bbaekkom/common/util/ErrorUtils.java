package com.samulnori.bbaekkom.common.util;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

/**
 * HTTP 에러 처리 유틸리티.
 */
@Component
@RequiredArgsConstructor
public class ErrorUtils {

    private final ObjectMapper objectMapper;

    /**
     * ApiResponse 표준 포맷으로 에러 응답을 작성합니다.
     *
     * @param response  HTTP 응답 객체
     * @param errorCode 반환할 에러 코드 (HTTP 상태코드와 메시지 포함)
     * @throws IOException 응답 쓰기 실패 시
     */
    public void writeErrorResponse(HttpServletResponse response, ErrorCode errorCode) throws IOException {
        response.setStatus(errorCode.getStatusValue());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE + ";charset=UTF-8");
        response.getWriter().write(
                objectMapper.writeValueAsString(
                        ApiResponse.error(errorCode.getStatusValue(), errorCode.getMessage())));
    }
}
