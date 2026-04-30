package com.samulnori.bbaekkom.domain.character.dto.response;

import com.samulnori.bbaekkom.domain.character.entity.Character;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterSummaryResponse {
    private final Long characterId;
    private final String characterName;
    private final String characterImageUrl;

    public static CharacterSummaryResponse from(Character character) {
        return CharacterSummaryResponse.builder()
                .characterId(character.getId())
                .characterName(character.getCharacterName())
                .characterImageUrl(character.getCharacterImageUrl())
                .build();
    }
}
