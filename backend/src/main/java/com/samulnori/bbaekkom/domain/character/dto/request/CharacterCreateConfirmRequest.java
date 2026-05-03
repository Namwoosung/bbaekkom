package com.samulnori.bbaekkom.domain.character.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class CharacterCreateConfirmRequest {

    @NotBlank
    private String candidateId;
}
