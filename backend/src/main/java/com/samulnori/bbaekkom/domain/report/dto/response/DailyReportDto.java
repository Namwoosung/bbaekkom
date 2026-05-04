package com.samulnori.bbaekkom.domain.report.dto.response;

import java.time.LocalDate;
import java.util.List;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class DailyReportDto {
    private final LocalDate date;
    private final int dailyReportCount;
    private final List<String> dailyChatSessionIds;
    private final Long weeklyReportId;
}
