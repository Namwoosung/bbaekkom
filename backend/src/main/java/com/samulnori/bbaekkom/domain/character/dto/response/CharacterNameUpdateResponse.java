package com.samulnori.bbaekkom.domain.character.dto.response;

import com.samulnori.bbaekkom.domain.character.entity.Character;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterNameUpdateResponse {

    private final Long characterId;
    private final String characterName;

    public static CharacterNameUpdateResponse from(Character character) {
        return CharacterNameUpdateResponse.builder()
                .characterId(character.getId())
                .characterName(character.getCharacterName())
                .build();
    }
}
