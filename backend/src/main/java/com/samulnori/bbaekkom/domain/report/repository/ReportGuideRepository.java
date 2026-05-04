package com.samulnori.bbaekkom.domain.report.repository;

import com.samulnori.bbaekkom.domain.report.entity.ReportGuide;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ReportGuideRepository extends JpaRepository<ReportGuide, Long> {
    List<ReportGuide> findByReportId(Long reportId);
}
