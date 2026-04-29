package com.samulnori.bbaekkom.domain.report.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class WeeklyReportDto {
    private final Long reportId;
    private final LocalDate periodStartDate;
    private final LocalDate periodEndDate;
    private final Integer totalChatSessions;
    private final Integer totalChatDurationSeconds;
    private final LocalDateTime createdAt;
}
