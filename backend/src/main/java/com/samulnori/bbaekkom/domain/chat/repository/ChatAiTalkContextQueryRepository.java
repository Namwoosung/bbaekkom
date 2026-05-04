package com.samulnori.bbaekkom.domain.chat.repository;

import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import jakarta.persistence.EntityManager;
import java.time.LocalDateTime;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class ChatAiTalkContextQueryRepository {

    private final EntityManager entityManager;

    public List<ChatMessage> findRecentCurrentSessionMessages(Long chatSessionId, int limit) {
        return entityManager.createQuery("""
                        SELECT cm
                        FROM ChatMessage cm
                        WHERE cm.chatSession.id = :chatSessionId
                        ORDER BY cm.createdAt DESC, cm.id DESC
                        """, ChatMessage.class)
                .setParameter("chatSessionId", chatSessionId)
                .setMaxResults(limit)
                .getResultList();
    }

    public List<ChatMessage> findRecentPastMessages(
            Long profileId,
            Long characterId,
            Long currentChatSessionId,
            LocalDateTime startAt,
            LocalDateTime endAt,
            int limit) {
        return entityManager.createQuery("""
                        SELECT cm
                        FROM ChatMessage cm
                        JOIN FETCH cm.chatSession cs
                        WHERE cs.character.profile.id = :profileId
                        AND cs.character.id = :characterId
                        AND cs.id <> :currentChatSessionId
                        AND cs.isActive = false
                        AND cs.startedAt >= :startAt
                        AND cs.startedAt < :endAt
                        ORDER BY cm.createdAt DESC, cm.id DESC
                        """, ChatMessage.class)
                .setParameter("profileId", profileId)
                .setParameter("characterId", characterId)
                .setParameter("currentChatSessionId", currentChatSessionId)
                .setParameter("startAt", startAt)
                .setParameter("endAt", endAt)
                .setMaxResults(limit)
                .getResultList();
    }

    public List<ChatSession> findRecentPastSessions(
            Long profileId,
            Long currentChatSessionId,
            LocalDateTime startAt,
            LocalDateTime endAt,
            int limit) {
        return entityManager.createQuery("""
                        SELECT cs
                        FROM ChatSession cs
                        JOIN FETCH cs.character c
                        WHERE c.profile.id = :profileId
                        AND cs.id <> :currentChatSessionId
                        AND cs.isActive = false
                        AND cs.conversationSummary IS NOT NULL
                        AND cs.conversationSummary <> ''
                        AND cs.startedAt >= :startAt
                        AND cs.startedAt < :endAt
                        ORDER BY cs.startedAt DESC, cs.id DESC
                        """, ChatSession.class)
                .setParameter("profileId", profileId)
                .setParameter("currentChatSessionId", currentChatSessionId)
                .setParameter("startAt", startAt)
                .setParameter("endAt", endAt)
                .setMaxResults(limit)
                .getResultList();
    }
}
