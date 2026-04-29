package com.samulnori.bbaekkom.domain.user.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.user.dto.request.PinRequest;
import com.samulnori.bbaekkom.domain.user.dto.response.NotificationSettingResponse;
import com.samulnori.bbaekkom.domain.user.dto.response.UserInfoResponse;
import com.samulnori.bbaekkom.domain.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 유저 관련 API 컨트롤러.
 * 내 정보 조회, 회원 탈퇴, 푸시 알림 설정, 핀 번호 관리 엔드포인트를 제공합니다.
 */
@RestController
@RequestMapping("/api/v1/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    /**
     * 내 정보 조회
     *
     * @param userId 인증된 사용자 ID
     * @return UserInfoResponse
     */
    @GetMapping
    public ResponseEntity<ApiResponse<UserInfoResponse>> getUserInfo(
            @AuthenticationPrincipal Long userId) {
        UserInfoResponse response = userService.getUserInfo(userId);
        return ResponseEntity.ok(ApiResponse.success(200, "내 정보 조회 성공", response));
    }

    /**
     * 회원 탈퇴
     *
     * @param userId 인증된 사용자 ID
     */
    @DeleteMapping
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            @AuthenticationPrincipal Long userId) {
        userService.deleteUser(userId);
        return ResponseEntity.ok(ApiResponse.success(200, "회원 탈퇴 성공"));
    }

    /**
     * 알람 설정 조회
     *
     * @param userId 인증된 사용자 ID
     * @return NotificationSettingResponse
     */
    @GetMapping("/notifications")
    public ResponseEntity<ApiResponse<NotificationSettingResponse>> getNotificationSetting(
            @AuthenticationPrincipal Long userId) {
        NotificationSettingResponse response = userService.getNotificationSetting(userId);
        return ResponseEntity.ok(ApiResponse.success(200, "알람 설정 조회 성공", response));
    }

    /**
     * 푸시 알람 설정 토글
     *
     * @param userId 인증된 사용자 ID
     * @return 갱신된 알람 설정 상태
     */
    @PostMapping("/notifications/push/toggle")
    public ResponseEntity<ApiResponse<NotificationSettingResponse>> togglePushNotification(
            @AuthenticationPrincipal Long userId) {
        NotificationSettingResponse response = userService.togglePushNotification(userId);
        return ResponseEntity.ok(ApiResponse.success(200, "푸시 알람 설정 토글 성공", response));
    }

    /**
     * PIN 설정 (등록 및 수정)
     *
     * @param userId  인증된 사용자 ID
     * @param request 4자리 PIN 번호
     */
    @PatchMapping("/pin")
    public ResponseEntity<ApiResponse<Void>> updatePin(
            @AuthenticationPrincipal Long userId,
            @RequestBody @Valid PinRequest request) {
        userService.updatePin(userId, request.getPin());
        return ResponseEntity.ok(ApiResponse.success(200, "PIN 설정 성공"));
    }

    /**
     * PIN 검증
     *
     * @param userId  인증된 사용자 ID
     * @param request 4자리 PIN 번호
     */
    @PostMapping("/pin/verify")
    public ResponseEntity<ApiResponse<Void>> verifyPin(
            @AuthenticationPrincipal Long userId,
            @RequestBody @Valid PinRequest request) {
        userService.verifyPin(userId, request.getPin());
        return ResponseEntity.ok(ApiResponse.success(200, "PIN 검증 성공"));
    }
}
