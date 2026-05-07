package com.samulnori.bbaekkom.domain.report.service;

import com.samulnori.bbaekkom.domain.report.service.ReportGenerationService.WeeklyReportGenerationBatchResult;
import java.time.LocalDate;
import java.time.ZoneId;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReportGenerationScheduler {

    private final ReportGenerationService reportGenerationService;

    @Value("${report.generation.zone:Asia/Seoul}")
    private String scheduleZone;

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
                "Weekly report generation summary - 주간 리포트 생성 요청: {}개, 주간 리포트 생성 완료: {}개",
                result.requestedCount(),
                result.completedCount());
    }
}
