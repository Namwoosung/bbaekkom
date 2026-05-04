package com.samulnori.bbaekkom.domain.profile.dto.response;

import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class SelectProfileResponse {

    private final Long profileId;
    private final LocalDateTime lastSelectedAt;

    public static SelectProfileResponse from(Profile profile) {
        return SelectProfileResponse.builder()
                .profileId(profile.getId())
                .lastSelectedAt(profile.getLastSelectedAt())
                .build();
    }
}
