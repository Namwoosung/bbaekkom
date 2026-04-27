package com.samulnori.bbaekkom.domain.report.repository;

import com.samulnori.bbaekkom.domain.report.entity.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ReportRepository extends JpaRepository<Report, Long> {

    /**
     * 보고서를 profile 및 user 정보와 함께 조회합니다.
     * 소유권 검증 시 추가적인 N+1 없이 user 정보까지 한 번에 가져옵니다.
     *
     * @param id 보고서 ID
     * @return profile, user 정보가 fetch join된 Report Optional
     */
    @Query("SELECT r FROM Report r " +
           "JOIN FETCH r.profile p " +
           "WHERE r.id = :id")
    Optional<Report> findByIdWithProfile(@Param("id") Long id);
}
