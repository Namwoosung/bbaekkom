package com.samulnori.bbaekkom.domain.profile.dto.response;

import com.samulnori.bbaekkom.common.enums.Gender;
import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CreateProfileResponse {

    private final Long profileId;
    private final String name;
    private final LocalDate birthDate;
    private final Gender gender;
    private final Integer developmentLevel;
    private final LocalDateTime createdAt;

    public static CreateProfileResponse from(Profile profile) {
        return CreateProfileResponse.builder()
                .profileId(profile.getId())
                .name(profile.getName())
                .birthDate(profile.getBirthDate())
                .gender(profile.getGender())
                .developmentLevel(profile.getDevelopmentLevel())
                .createdAt(profile.getCreatedAt())
                .build();
    }
}
