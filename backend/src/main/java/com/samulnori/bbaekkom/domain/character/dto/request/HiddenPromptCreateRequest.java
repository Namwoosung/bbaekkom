package com.samulnori.bbaekkom.domain.character.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class HiddenPromptCreateRequest {

    @NotBlank(message = "프롬프트 내용은 필수입니다.")
    @Size(max = 300, message = "프롬프트는 최대 300자까지 입력 가능합니다.")
    private String prompt;

    public HiddenPromptCreateRequest(String prompt) {
        this.prompt = prompt;
    }
}
