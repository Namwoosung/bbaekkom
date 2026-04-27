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
     * @param email         OAuth 제공자에서 받은 이메일
     * @param provider      OAuth 제공자 이름 (kakao, google)
     * @param isPushEnabled 푸시 알림 수신 동의 여부
     * @return 생성된 User 엔티티
     */
    public static User create(String email, String provider, Boolean isPushEnabled) {
        LocalDateTime now = LocalDateTime.now();
        return User.builder()
                .email(email)
                .provider(provider)
                .isPushEnabled(isPushEnabled)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

}
