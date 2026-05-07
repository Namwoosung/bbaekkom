package com.samulnori.bbaekkom.domain.report.service;

import java.time.LocalDate;
import java.time.ZoneId;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReportGenerationScheduler {

    private static final ZoneId SCHEDULE_ZONE = ZoneId.of("Asia/Seoul");

    private final ReportGenerationService reportGenerationService;

    @Scheduled(cron = "0 0 0 * * MON", zone = "Asia/Seoul")
    public void generateWeeklyReports() {
        LocalDate generationDate = LocalDate.now(SCHEDULE_ZONE);
        log.info("Weekly report generation started - generationDate: {}", generationDate);
        reportGenerationService.generateWeeklyReports(generationDate);
        log.info("Weekly report generation finished - generationDate: {}", generationDate);
    }
}
