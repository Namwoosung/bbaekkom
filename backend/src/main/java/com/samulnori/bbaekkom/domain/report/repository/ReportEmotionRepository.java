package com.samulnori.bbaekkom.domain.report.repository;

import com.samulnori.bbaekkom.domain.report.entity.ReportEmotion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ReportEmotionRepository extends JpaRepository<ReportEmotion, Long> {
    @Query("SELECT re FROM ReportEmotion re JOIN FETCH re.emotion WHERE re.report.id = :reportId ORDER BY re.score DESC")
    List<ReportEmotion> findByReportIdWithEmotion(@Param("reportId") Long reportId);
}
