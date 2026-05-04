package com.samulnori.bbaekkom.domain.character.dto.response;

import com.samulnori.bbaekkom.domain.character.entity.HiddenPrompt;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class HiddenPromptSummaryResponse {

    private final Long hiddenPromptId;
    private final String prompt;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public static HiddenPromptSummaryResponse from(HiddenPrompt hiddenPrompt) {
        return HiddenPromptSummaryResponse.builder()
                .hiddenPromptId(hiddenPrompt.getId())
                .prompt(hiddenPrompt.getPrompt())
                .createdAt(hiddenPrompt.getCreatedAt())
                .updatedAt(hiddenPrompt.getUpdatedAt())
                .build();
    }
}
