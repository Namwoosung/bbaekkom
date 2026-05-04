package com.samulnori.bbaekkom.domain.character.client.dto.request;

import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CharacterAiGenerateRequest {

    private final byte[] imageContent;
    private final String fileName;
    private final String contentType;
    private final String objectName;
    private final List<CharacterAiPersonalityRequest> availablePersonalities;
}
