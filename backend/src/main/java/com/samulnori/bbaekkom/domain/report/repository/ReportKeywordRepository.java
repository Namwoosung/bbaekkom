package com.samulnori.bbaekkom.domain.report.repository;

import com.samulnori.bbaekkom.domain.report.entity.ReportKeyword;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReportKeywordRepository extends JpaRepository<ReportKeyword, Long> {
    @Query("SELECT rk FROM ReportKeyword rk WHERE rk.report.id = :reportId ORDER BY rk.frequency DESC")
    List<ReportKeyword> findByReportIdOrderByFrequencyDesc(@Param("reportId") Long reportId);
}
