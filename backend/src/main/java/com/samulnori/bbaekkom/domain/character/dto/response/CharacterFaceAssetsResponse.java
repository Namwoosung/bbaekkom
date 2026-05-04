package com.samulnori.bbaekkom.domain.character.dto.response;

import com.fasterxml.jackson.databind.JsonNode;
import com.samulnori.bbaekkom.common.enums.Emotion;
import com.samulnori.bbaekkom.domain.character.entity.Face;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterFaceAssetsResponse {

    private final Emotion emotion;
    private final String leftEyeImageUrl;
    private final String rightEyeImageUrl;
    private final String noseImageUrl;
    private final String mouthImageUrl;
    private final JsonNode partMetadata;

    public static CharacterFaceAssetsResponse of(Face face, JsonNode partMetadata) {
        return CharacterFaceAssetsResponse.builder()
                .emotion(face.getEmotion())
                .leftEyeImageUrl(face.getLeftEyeUrl())
                .rightEyeImageUrl(face.getRightEyeUrl())
                .noseImageUrl(face.getNoseUrl())
                .mouthImageUrl(face.getMouthUrl())
                .partMetadata(partMetadata)
                .build();
    }
}
