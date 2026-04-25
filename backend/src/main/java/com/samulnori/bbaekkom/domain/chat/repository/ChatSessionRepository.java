package com.samulnori.bbaekkom.domain.chat.repository;

import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ChatSessionRepository extends JpaRepository<ChatSession, Long> {

    @Query("SELECT cs FROM ChatSession cs " +
           "JOIN FETCH cs.character c " +
           "JOIN FETCH c.profile p " +
           "JOIN FETCH p.user u " +
           "WHERE cs.id = :id")
    Optional<ChatSession> findByIdWithProfile(@Param("id") Long id);
}
