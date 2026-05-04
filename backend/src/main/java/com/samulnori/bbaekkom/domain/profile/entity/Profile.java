package com.samulnori.bbaekkom.domain.profile.entity;

import com.samulnori.bbaekkom.domain.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import com.samulnori.bbaekkom.common.enums.Gender;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "profiles")
public class Profile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "profile_id", columnDefinition = "bigint unsigned")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 20)
    private String name;

    @Column(name = "birth_date", nullable = false)
    private LocalDate birthDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Gender gender;

    @Column(name = "development_level", nullable = false, columnDefinition = "tinyint unsigned")
    private Integer developmentLevel;

    @Column(name = "last_selected_at")
    private LocalDateTime lastSelectedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public static Profile create(User user, String name, LocalDate birthDate, Gender gender, Integer developmentLevel) {
        Profile profile = new Profile();
        profile.user = user;
        profile.name = name;
        profile.birthDate = birthDate;
        profile.gender = gender;
        profile.developmentLevel = developmentLevel;
        LocalDateTime now = LocalDateTime.now();
        profile.createdAt = now;
        profile.updatedAt = now;
        profile.lastSelectedAt = null; // 생성 시에는 선택되지 않은 상태로 둡니다.
        return profile;
    }

    public boolean update(String name, LocalDate birthDate, Gender gender, Integer developmentLevel) {
        boolean isUpdated = false;
        
        if (name != null && !name.equals(this.name)) {
            this.name = name;
            isUpdated = true;
        }
        if (birthDate != null && !birthDate.equals(this.birthDate)) {
            this.birthDate = birthDate;
            isUpdated = true;
        }
        if (gender != null && !gender.equals(this.gender)) {
            this.gender = gender;
            isUpdated = true;
        }
        if (developmentLevel != null && !developmentLevel.equals(this.developmentLevel)) {
            this.developmentLevel = developmentLevel;
            isUpdated = true;
        }
        
        if (isUpdated) {
            this.updatedAt = LocalDateTime.now();
        }
        
        return isUpdated;
    }

    public void select() {
        this.lastSelectedAt = LocalDateTime.now();
    }
}
