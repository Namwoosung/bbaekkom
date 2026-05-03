package com.samulnori.bbaekkom.domain.character.dto.response;

import com.fasterxml.jackson.databind.JsonNode;
import com.samulnori.bbaekkom.common.enums.Emotion;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterRenderResourceResponse {

    private final Long characterId;
    private final String characterName;
    private final String objectName;
    private final CharacterPersonalityResponse personality;
    private final String speakingStyle;
    private final String voiceType;
    private final String baseImageUrl;
    private final String thumbnailImageUrl;
    private final Emotion defaultEmotion;
    private final JsonNode facePosition;
    private final List<CharacterFaceAssetsResponse> faceAssets;

    public static CharacterRenderResourceResponse of(
            Character character,
            Emotion defaultEmotion,
            JsonNode facePosition,
            List<CharacterFaceAssetsResponse> faceAssets) {
        return CharacterRenderResourceResponse.builder()
                .characterId(character.getId())
                .characterName(character.getCharacterName())
                .objectName(character.getObjectName())
                .personality(CharacterPersonalityResponse.from(character.getPersonality()))
                .speakingStyle(character.getSpeakingStyle())
                .voiceType(character.getVoiceType())
                .baseImageUrl(character.getCharacterImageUrl())
                .thumbnailImageUrl(character.getThumbnailImageUrl())
                .defaultEmotion(defaultEmotion)
                .facePosition(facePosition)
                .faceAssets(faceAssets)
                .build();
    }
}
