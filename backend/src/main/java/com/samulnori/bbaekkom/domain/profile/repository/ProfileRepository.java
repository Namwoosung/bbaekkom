package com.samulnori.bbaekkom.domain.profile.repository;

import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ProfileRepository extends JpaRepository<Profile, Long> {

    /**
     * 프로필을 user 정보와 함께 조회합니다.
     * 소유권 검증 시 추가 N+1 없이 user 정보까지 한 번에 가져옵니다.
     *
     * @param id 프로필 ID
     * @return user 정보가 fetch join된 Profile Optional
     */
    @Query("SELECT p FROM Profile p JOIN FETCH p.user u WHERE p.id = :id")
    Optional<Profile> findByIdWithUser(@Param("id") Long id);

    /**
     * 특정 유저가 보유한 모든 프로필을 조회합니다.
     */
    List<Profile> findAllByUserId(Long userId);

    /**
     * 특정 유저가 생성한 프로필의 총 개수를 반환합니다.
     */
    long countByUserId(Long userId);
}
