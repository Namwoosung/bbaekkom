package com.samulnori.bbaekkom.domain.profile.dto.request;

import com.samulnori.bbaekkom.common.enums.Gender;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.PastOrPresent;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class UpdateProfileRequest {

    // 존재하는 필드만 수정 (PATCH)
    private String name;
    @PastOrPresent(message = "생년월일은 미래의 날짜일 수 없습니다.")
    private LocalDate birthDate;
    private Gender gender;
    @Min(value = 1, message = "발달 수준은 1 이상이어야 합니다.")
    @Max(value = 5, message = "발달 수준은 5 이하여야 합니다.")
    private Integer developmentLevel;
}
