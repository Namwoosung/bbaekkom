package com.samulnori.bbaekkom.domain.profile.dto.response;

import com.samulnori.bbaekkom.common.enums.Gender;
import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ProfileResponse {

    private final Long profileId;
    private final String name;
    private final LocalDate birthDate;
    private final Gender gender;
    private final Integer developmentLevel;
    private final LocalDateTime lastSelectedAt;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public static ProfileResponse from(Profile profile) {
        return ProfileResponse.builder()
                .profileId(profile.getId())
                .name(profile.getName())
                .birthDate(profile.getBirthDate())
                .gender(profile.getGender())
                .developmentLevel(profile.getDevelopmentLevel())
                .lastSelectedAt(profile.getLastSelectedAt())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }
}
