package com.samulnori.bbaekkom.domain.character.client.dto.response;

import com.fasterxml.jackson.annotation.JsonAutoDetect;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@JsonIgnoreProperties(ignoreUnknown = true)
@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CharacterAiGenerateResponse {

    private CharacterAiMetadataResponse character;
    private CharacterAiImageResponse image;
    private CharacterAiFacePositionResponse facePosition;
}
