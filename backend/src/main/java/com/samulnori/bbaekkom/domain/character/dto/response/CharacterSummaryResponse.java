package com.samulnori.bbaekkom.domain.character.dto.response;

import com.samulnori.bbaekkom.domain.character.entity.Character;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterSummaryResponse {
    private final Long id;
    private final String characterName;
    private final String characterImageUrl;

    public static CharacterSummaryResponse from(Character character) {
        return CharacterSummaryResponse.builder()
                .id(character.getId())
                .characterName(character.getCharacterName())
                .characterImageUrl(character.getCharacterImageUrl())
                .build();
    }
}
