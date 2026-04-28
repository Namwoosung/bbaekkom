package com.samulnori.bbaekkom.domain.character.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CharacterNameUpdateRequest {

    @NotBlank(message = "캐릭터 이름은 필수입니다.")
    @Size(max = 20, message = "캐릭터 이름은 최대 20자까지 입력 가능합니다.")
    private String characterName;

    public CharacterNameUpdateRequest(String characterName) {
        this.characterName = characterName;
    }
}
