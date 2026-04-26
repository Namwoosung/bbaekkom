package com.samulnori.bbaekkom.common.security;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Collections;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * 모든 HTTP 요청에서 Authorization 헤더의 JWT를 검증하는 필터.
 * 유효한 토큰이면 userId를 principal로 SecurityContext에 인증 정보를 설정하고,
 * 유효하지 않으면 SecurityContext를 비운 채 다음 필터로 진행합니다.
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtProvider jwtProvider;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String token = extractBearerToken(request);

        if (token != null) {
            try {
                jwtProvider.validateToken(token);
                Long userId = jwtProvider.extractUserId(token);

                // userId를 principal로 하는 인증 객체 생성 (권한 목록은 현재 비어 있음)
                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(userId, null, Collections.emptyList());
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                SecurityContextHolder.getContext().setAuthentication(authentication);

            } catch (BbaekkomException e) {
                // 유효하지 않거나 만료된 토큰 → SecurityContext 비움
                // 이후 인가 단계에서 AuthenticationEntryPoint가 401을 반환
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }

    /**
     * HTTP 요청 헤더에서 Bearer 토큰을 추출합니다.
     *
     * @param request HTTP 요청
     * @return 토큰 문자열, 헤더가 없거나 형식이 맞지 않으면 null
     */
    private String extractBearerToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }
}
