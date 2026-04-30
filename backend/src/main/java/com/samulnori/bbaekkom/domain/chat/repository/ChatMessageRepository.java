package com.samulnori.bbaekkom.domain.chat.repository;

import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    @Query("SELECT cm FROM ChatMessage cm " +
           "WHERE cm.chatSession.id = :chatSessionId " +
           "AND (:cursor IS NULL OR cm.id < :cursor) " +
           "ORDER BY cm.id DESC")
    List<ChatMessage> findMessagesBeforeCursor(
            @Param("chatSessionId") Long chatSessionId,
            @Param("cursor") Long cursor,
            Pageable pageable);

    @Query("SELECT cm FROM ChatMessage cm " +
           "WHERE cm.chatSession.id = :chatSessionId " +
           "ORDER BY cm.id ASC")
    List<ChatMessage> findAllByChatSessionIdOrderByIdAsc(@Param("chatSessionId") Long chatSessionId);
}
