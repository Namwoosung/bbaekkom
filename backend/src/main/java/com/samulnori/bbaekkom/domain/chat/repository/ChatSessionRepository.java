package com.samulnori.bbaekkom.domain.chat.repository;

import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatSessionRepository extends JpaRepository<ChatSession, Long> {
}
