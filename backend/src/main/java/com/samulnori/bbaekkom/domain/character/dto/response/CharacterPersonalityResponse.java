package com.samulnori.bbaekkom.domain.character.dto.response;

import com.samulnori.bbaekkom.domain.character.entity.Personality;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterPersonalityResponse {

    private final Long personalityId;
    private final String personalityName;

    public static CharacterPersonalityResponse from(Personality personality) {
        return CharacterPersonalityResponse.builder()
                .personalityId(personality.getId())
                .personalityName(personality.getPersonalityName())
                .build();
    }
}
