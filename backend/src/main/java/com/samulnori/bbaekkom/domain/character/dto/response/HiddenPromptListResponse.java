package com.samulnori.bbaekkom.domain.character.dto.response;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class HiddenPromptListResponse {

    private final List<HiddenPromptSummaryResponse> prompts;

    public static HiddenPromptListResponse of(List<HiddenPromptSummaryResponse> prompts) {
        return HiddenPromptListResponse.builder()
                .prompts(prompts)
                .build();
    }
}
