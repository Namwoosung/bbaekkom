package com.samulnori.bbaekkom.domain.user.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Builder(access = AccessLevel.PRIVATE)
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id", columnDefinition = "bigint unsigned")
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, length = 50)
    private String provider;

    @Column(name = "pin_hash")
    private String pinHash;

    @Column(name = "is_push_enabled", nullable = false)
    private Boolean isPushEnabled;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /**
     * OAuth 소셜 로그인으로 신규 사용자를 생성합니다.
     *
     * @param email    OAuth 제공자에서 받은 이메일
     * @param provider OAuth 제공자 이름 (kakao, google)
     * @return 생성된 User 엔티티
     */
    public static User create(String email, String provider) {
        LocalDateTime now = LocalDateTime.now();
        return User.builder()
                .email(email)
                .provider(provider)
                .isPushEnabled(false) // 기본 false로 생성하고 사용자가 변경할 수 있도록 함
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    /**
     * PIN 번호 해시값을 업데이트합니다.
     *
     * @param pinHash 암호화된 PIN
     */
    public void updatePinHash(String pinHash) {
        this.pinHash = pinHash;
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * 푸시 알림 설정 상태를 업데이트합니다.
     *
     * @param isPushEnabled 변경할 알림 설정 여부
     */
    public void updatePushEnabled(boolean isPushEnabled) {
        this.isPushEnabled = isPushEnabled;
        this.updatedAt = LocalDateTime.now();
    }
}
