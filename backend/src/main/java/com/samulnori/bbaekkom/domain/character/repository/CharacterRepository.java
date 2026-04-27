package com.samulnori.bbaekkom.domain.character.repository;

import com.samulnori.bbaekkom.domain.character.entity.Character;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.Optional;

public interface CharacterRepository extends JpaRepository<Character, Long> {

    @Query("SELECT c FROM Character c " +
           "JOIN FETCH c.profile p " +
           "JOIN FETCH p.user u " +
           "WHERE c.id = :id")
    Optional<Character> findByIdWithProfile(@Param("id") Long id);

    Page<Character> findAllByProfileId(Long profileId, Pageable pageable);

    Optional<Character> findFirstByProfileIdOrderByLastChatAtDesc(Long profileId);
}
