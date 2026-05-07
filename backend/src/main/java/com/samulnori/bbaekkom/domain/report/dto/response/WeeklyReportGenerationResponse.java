package com.samulnori.bbaekkom.domain.report.dto.response;

import java.time.LocalDate;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class WeeklyReportGenerationResponse {

    private final Long profileId;
    private final Long reportId;
    private final LocalDate periodStartDate;
    private final LocalDate periodEndDate;
    private final Boolean generated;
    private final String reason;
}
