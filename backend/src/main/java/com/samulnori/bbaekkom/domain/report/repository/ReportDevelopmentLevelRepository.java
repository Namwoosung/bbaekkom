package com.samulnori.bbaekkom.domain.report.repository;

import com.samulnori.bbaekkom.domain.report.entity.ReportDevelopmentLevel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ReportDevelopmentLevelRepository extends JpaRepository<ReportDevelopmentLevel, Long> {
    Optional<ReportDevelopmentLevel> findByReportId(Long reportId);
}
