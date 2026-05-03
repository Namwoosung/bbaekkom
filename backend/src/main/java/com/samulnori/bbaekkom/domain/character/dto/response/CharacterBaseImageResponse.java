package com.samulnori.bbaekkom.domain.character.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterBaseImageResponse {

    private final String imageUrl;

    public static CharacterBaseImageResponse from(String imageUrl) {
        return CharacterBaseImageResponse.builder()
                .imageUrl(imageUrl)
                .build();
    }
}
