package com.samulnori.bbaekkom.domain.user.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class PinRequest {

    @NotBlank(message = "PIN은 필수입니다.")
    @Pattern(regexp = "^[0-9]{4}$", message = "PIN은 4자리 숫자여야 합니다.")
    private String pin;
}
