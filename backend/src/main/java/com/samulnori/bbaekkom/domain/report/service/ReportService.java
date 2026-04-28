package com.samulnori.bbaekkom.domain.report.service;

import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import com.samulnori.bbaekkom.domain.report.dto.response.DailyReportDto;
import com.samulnori.bbaekkom.domain.report.dto.response.MonthlyReportResponse;
import com.samulnori.bbaekkom.domain.report.entity.Report;
import com.samulnori.bbaekkom.domain.report.repository.ReportRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReportService {

    private final ReportRepository reportRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final OwnershipValidator ownershipValidator;

    /**
     * 월 별 리포트 생성 여부 조회 API
     *
     * @param profileId 프로필 ID
     * @param year 조회할 년도 (선택)
     * @param month 조회할 월 (선택)
     * @return 월 별 리포트 생성 여부 조회 결과
     */
    public MonthlyReportResponse getMonthlyReportStatus(Long profileId, Integer year, Integer month) {
        // TODO: JWT 인증 연동 시 실제 사용자 ID 검증 로직 추가 (현재는 profile 존재 여부만 검증)
        // ownershipValidator.validateProfileOwner(profileId, currentUserId);

        LocalDate now = LocalDate.now();
        int targetYear = (year != null) ? year : now.getYear();
        int targetMonth = (month != null) ? month : now.getMonthValue();

        YearMonth yearMonth = YearMonth.of(targetYear, targetMonth);
        LocalDate startDate = yearMonth.atDay(1);
        LocalDate endDate = yearMonth.atEndOfMonth();

        // 1. 해당 월에 생성된 ChatSessions 조회
        List<ChatSession> chatSessions = chatSessionRepository.findByProfileIdAndDateRange(
                profileId, 
                startDate.atStartOfDay(), 
                endDate.plusDays(1).atStartOfDay()
        );

        // 2. 해당 월이 포함된 Weekly Reports 조회
        List<Report> reports = reportRepository.findByProfileIdAndDateRange(
                profileId, 
                startDate, 
                endDate
        );

        // 3. 날짜별로 ChatSession 그룹화
        Map<LocalDate, List<ChatSession>> sessionsByDate = chatSessions.stream()
                .collect(Collectors.groupingBy(cs -> cs.getStartedAt().toLocalDate()));

        // 4. 응답 데이터 조립
        List<DailyReportDto> days = new ArrayList<>();
        for (int i = 1; i <= yearMonth.lengthOfMonth(); i++) {
            LocalDate date = yearMonth.atDay(i);
            
            List<ChatSession> dailySessions = sessionsByDate.getOrDefault(date, Collections.emptyList());
            
            Long weeklyReportId = null;
            for (Report report : reports) {
                if (!date.isBefore(report.getPeriodStartDate()) && !date.isAfter(report.getPeriodEndDate())) {
                    weeklyReportId = report.getId();
                    break; // 하나의 일자는 하나의 주간 레포트에 속한다고 가정
                }
            }
            
            days.add(DailyReportDto.builder()
                    .date(date)
                    .dailyReportCount(dailySessions.size())
                    .dailyChatSessionIds(dailySessions.stream()
                            .map(ChatSession::getId)
                            .collect(Collectors.toList()))
                    .weeklyReportId(weeklyReportId)
                    .build());
        }

        return MonthlyReportResponse.builder()
                .year(targetYear)
                .month(targetMonth)
                .days(days)
                .build();
    }
}
