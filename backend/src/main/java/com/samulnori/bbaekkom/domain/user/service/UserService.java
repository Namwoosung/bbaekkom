package com.samulnori.bbaekkom.domain.user.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.user.dto.response.NotificationSettingResponse;
import com.samulnori.bbaekkom.domain.user.dto.response.UserInfoResponse;
import com.samulnori.bbaekkom.domain.user.entity.User;
import com.samulnori.bbaekkom.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 유저 관리(내 정보 조회, 회원 탈퇴, 알림 설정, PIN 관리) 비즈니스 로직.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * 내 정보(이메일, 소셜 제공자, 푸시 알림 여부, 핀 존재 여부)를 반환합니다.
     *
     * @param userId 인증된 사용자 ID
     * @return UserInfoResponse
     */
    public UserInfoResponse getUserInfo(Long userId) {
        User user = findUserOrThrow(userId);
        return UserInfoResponse.from(user);
    }

    /**
     * 회원 탈퇴 처리를 합니다.
     * 연관된 엔티티들은 영속성 전이(Cascade) 또는 DB 제약 조건에 따라 삭제되어야 합니다.
     *
     * @param userId 인증된 사용자 ID
     */
    @Transactional
    public void deleteUser(Long userId) {
        User user = findUserOrThrow(userId);
        userRepository.delete(user);
    }

    /**
     * 알람 설정 여부를 반환합니다.
     *
     * @param userId 인증된 사용자 ID
     * @return NotificationSettingResponse
     */
    public NotificationSettingResponse getNotificationSetting(Long userId) {
        User user = findUserOrThrow(userId);
        return NotificationSettingResponse.from(user.getIsPushEnabled());
    }

    /**
     * 푸시 알람 설정을 토글(Toggle)합니다.
     *
     * @param userId 인증된 사용자 ID
     * @return 갱신된 알람 설정 상태
     */
    @Transactional
    public NotificationSettingResponse togglePushNotification(Long userId) {
        User user = findUserOrThrow(userId);
        user.updatePushEnabled(!user.getIsPushEnabled());
        return NotificationSettingResponse.from(user.getIsPushEnabled());
    }

    /**
     * 새로운 PIN 번호를 암호화하여 저장합니다. (등록 및 수정)
     *
     * @param userId 인증된 사용자 ID
     * @param rawPin 평문 PIN (4자리 숫자)
     */
    @Transactional
    public void updatePin(Long userId, String rawPin) {
        User user = findUserOrThrow(userId);
        String encodedPin = passwordEncoder.encode(rawPin);
        user.updatePinHash(encodedPin);
    }

    /**
     * 전달된 PIN 번호가 기존 등록된 PIN 번호와 일치하는지 검증합니다.
     *
     * @param userId 인증된 사용자 ID
     * @param rawPin 평문 PIN (4자리 숫자)
     */
    public void verifyPin(Long userId, String rawPin) {
        User user = findUserOrThrow(userId);

        if (user.getPinHash() == null) {
            throw new BbaekkomException(ErrorCode.PIN_NOT_SET);
        }

        if (!passwordEncoder.matches(rawPin, user.getPinHash())) {
            throw new BbaekkomException(ErrorCode.INVALID_PIN);
        }
    }

    /**
     * 공통: ID로 유저를 조회하거나 없으면 예외를 발생시킵니다.
     */
    private User findUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.USER_NOT_FOUND));
    }
}
