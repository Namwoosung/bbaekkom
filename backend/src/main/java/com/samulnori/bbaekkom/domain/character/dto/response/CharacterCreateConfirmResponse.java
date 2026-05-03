package com.samulnori.bbaekkom.domain.character.dto.response;

import com.fasterxml.jackson.databind.JsonNode;
import com.samulnori.bbaekkom.common.enums.Emotion;
import com.samulnori.bbaekkom.domain.character.client.dto.response.CharacterAiFacePositionResponse;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.entity.Face;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterCreateConfirmResponse {

    private final Long profileId;
    private final Long characterId;
    private final String characterName;
    private final String objectName;
    private final CharacterPersonalityResponse personality;
    private final String speakingStyle;
    private final String voiceType;
    private final CharacterBaseImageResponse baseImage;
    private final String thumbnailImageUrl;
    private final Emotion defaultEmotion;
    private final CharacterFaceAssetsResponse faceAssets;
    private final CharacterAiFacePositionResponse facePosition;
    private final LocalDateTime createdAt;

    public static CharacterCreateConfirmResponse of(
            Character character,
            Face defaultFace,
            JsonNode partMetadata,
            CharacterAiFacePositionResponse facePosition,
            Emotion defaultEmotion) {
        return CharacterCreateConfirmResponse.builder()
                .profileId(character.getProfile().getId())
                .characterId(character.getId())
                .characterName(character.getCharacterName())
                .objectName(character.getObjectName())
                .personality(CharacterPersonalityResponse.from(character.getPersonality()))
                .speakingStyle(character.getSpeakingStyle())
                .voiceType(character.getVoiceType())
                .baseImage(CharacterBaseImageResponse.from(character.getCharacterImageUrl()))
                .thumbnailImageUrl(character.getThumbnailImageUrl())
                .defaultEmotion(defaultEmotion)
                .faceAssets(CharacterFaceAssetsResponse.of(defaultFace, partMetadata))
                .facePosition(facePosition)
                .createdAt(character.getCreatedAt())
                .build();
    }
}
