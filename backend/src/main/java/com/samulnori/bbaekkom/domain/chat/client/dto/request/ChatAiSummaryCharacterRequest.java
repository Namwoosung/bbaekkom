package com.samulnori.bbaekkom.domain.chat.client.dto.request;

import com.samulnori.bbaekkom.domain.character.entity.Character;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatAiSummaryCharacterRequest {

    private final String characterName;
    private final String objectName;
    private final String personality;
    private final String speakingStyle;

    public static ChatAiSummaryCharacterRequest from(Character character) {
        return ChatAiSummaryCharacterRequest.builder()
                .characterName(character.getCharacterName())
                .objectName(character.getObjectName())
                .personality(character.getPersonality().getPersonalityName())
                .speakingStyle(character.getSpeakingStyle())
                .build();
    }
}
