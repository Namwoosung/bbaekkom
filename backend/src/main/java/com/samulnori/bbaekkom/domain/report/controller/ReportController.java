package com.samulnori.bbaekkom.domain.report.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.report.dto.response.DailyReportListResponse;
import com.samulnori.bbaekkom.domain.report.dto.response.MonthlyReportResponse;
import com.samulnori.bbaekkom.domain.report.dto.response.WeeklyReportDetailResponse;
import com.samulnori.bbaekkom.domain.report.service.ReportService;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/profiles/{profile_id}/reports")
@Validated
public class ReportController {

    private final ReportService reportService;

    /**
     * 월 별 리포트 생성 여부 조회 API
     *
     * @param profileId 프로필 ID
     * @param year 조회할 년도 (선택)
     * @param month 조회할 월 (선택)
     * @return 월 별 리포트 생성 여부 조회 결과
     */
    @GetMapping
    public ResponseEntity<ApiResponse<MonthlyReportResponse>> getMonthlyReportStatus(
            @PathVariable("profile_id") Long profileId,
            @RequestParam(name = "year", required = false) Integer year,
            @RequestParam(name = "month", required = false) Integer month) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID 검증 로직 추가 필요

        MonthlyReportResponse response = reportService.getMonthlyReportStatus(profileId, year, month);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "월 별 리포트 생성 여부 조회 성공",
                        response));
    }

    /**
     * 일 별 리포트 목록 조회 API
     *
     * @param profileId 프로필 ID
     * @param date 조회할 날짜 (YYYY-MM-DD)
     * @return 일 별 리포트 목록 조회 결과
     */
    @GetMapping("/daily")
    public ResponseEntity<ApiResponse<DailyReportListResponse>> getDailyReportList(
            @PathVariable("profile_id") Long profileId,
            @RequestParam(name = "date") LocalDate date) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID 검증 로직 추가 필요

        DailyReportListResponse response = reportService.getDailyReportList(profileId, date);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "일 별 리포트 목록 조회 성공",
                        response));
    }

    /**
     * 주간 리포트 상세 조회 API
     *
     * @param profileId 프로필 ID
     * @param reportId 리포트 ID
     * @return 주간 리포트 상세 정보
     */
    @GetMapping("/{report_id}")
    public ResponseEntity<ApiResponse<WeeklyReportDetailResponse>> getWeeklyReportDetail(
            @PathVariable("profile_id") Long profileId,
            @PathVariable("report_id") Long reportId) {

        // TODO: JWT 구현 완료 후 실제 로그인된 유저 ID 검증 로직 추가 필요

        WeeklyReportDetailResponse response = reportService.getWeeklyReportDetail(profileId, reportId);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "주간 리포트 상세 조회 성공",
                        response));
    }
}
