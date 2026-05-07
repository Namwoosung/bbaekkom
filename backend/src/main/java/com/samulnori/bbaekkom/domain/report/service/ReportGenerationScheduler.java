package com.samulnori.bbaekkom.domain.report.service;

import com.samulnori.bbaekkom.domain.report.service.ReportGenerationService.WeeklyReportGenerationBatchResult;
import java.time.LocalDate;
import java.time.ZoneId;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class ReportGenerationScheduler {

    private final ReportGenerationService reportGenerationService;
    private final String scheduleZone;

    public ReportGenerationScheduler(
            ReportGenerationService reportGenerationService,
            @Value("${report.generation.zone:Asia/Seoul}") String scheduleZone) {
        this.reportGenerationService = reportGenerationService;
        this.scheduleZone = scheduleZone;
    }

    @Scheduled(
            cron = "${report.generation.cron:0 0 0 * * MON}",
            zone = "${report.generation.zone:Asia/Seoul}")
    public void generateWeeklyReports() {
        LocalDate generationDate = LocalDate.now(ZoneId.of(scheduleZone));
        log.info("Weekly report generation started - generationDate: {}", generationDate);
        WeeklyReportGenerationBatchResult result = reportGenerationService.generateWeeklyReports(generationDate);
        log.info(
                "Weekly report generation finished - generationDate: {}, requestedCount: {}, completedCount: {}",
                generationDate,
                result.requestedCount(),
                result.completedCount());
        log.info(
                "Weekly report generation summary - weeklyReportRequests: {}, weeklyReportCompleted: {}",
                result.requestedCount(),
                result.completedCount());
    }
}
