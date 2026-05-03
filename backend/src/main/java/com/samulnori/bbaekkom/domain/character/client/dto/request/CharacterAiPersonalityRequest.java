package com.samulnori.bbaekkom.domain.character.client.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.samulnori.bbaekkom.domain.character.entity.Personality;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterAiPersonalityRequest {

    @JsonProperty("personalityId")
    private final Long personalityId;

    @JsonProperty("personalityName")
    private final String personalityName;

    public static CharacterAiPersonalityRequest from(Personality personality) {
        return CharacterAiPersonalityRequest.builder()
                .personalityId(personality.getId())
                .personalityName(personality.getPersonalityName())
                .build();
    }
}
