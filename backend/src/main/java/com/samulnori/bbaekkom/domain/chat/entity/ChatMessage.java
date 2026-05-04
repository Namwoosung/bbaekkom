package com.samulnori.bbaekkom.domain.chat.entity;

import com.samulnori.bbaekkom.common.enums.SenderType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.springframework.lang.NonNull;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "chat_messages")
public class ChatMessage {

    private static final int MAX_CONTENT_LENGTH = 2000;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "chat_message_id", columnDefinition = "bigint unsigned")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_session_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ChatSession chatSession;

    @Enumerated(EnumType.STRING)
    @Column(name = "sender_type", nullable = false)
    private SenderType senderType;

    @Column(nullable = false, length = 2000)
    private String content;

    @Column(name = "response_latency_ms", columnDefinition = "int unsigned")
    private Integer responseLatencyMs;

    @Column(name = "is_interrupted", nullable = false)
    private Boolean isInterrupted;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @NonNull
    public static ChatMessage createUserMessage(
            ChatSession chatSession,
            String content,
            Boolean isInterrupted) {
        return create(chatSession, SenderType.USER, content, null, isInterrupted);
    }

    @NonNull
    public static ChatMessage createSystemMessage(
            ChatSession chatSession,
            String content,
            Integer responseLatencyMs) {
        return create(chatSession, SenderType.SYSTEM, content, responseLatencyMs, false);
    }

    @NonNull
    private static ChatMessage create(
            ChatSession chatSession,
            SenderType senderType,
            String content,
            Integer responseLatencyMs,
            Boolean isInterrupted) {
        ChatMessage chatMessage = new ChatMessage();
        chatMessage.chatSession = chatSession;
        chatMessage.senderType = senderType;
        chatMessage.content = normalizeContent(content);
        chatMessage.responseLatencyMs = responseLatencyMs;
        chatMessage.isInterrupted = Boolean.TRUE.equals(isInterrupted);
        chatMessage.createdAt = LocalDateTime.now();
        return chatMessage;
    }

    private static String normalizeContent(String content) {
        if (content == null) {
            return "";
        }
        if (content.length() <= MAX_CONTENT_LENGTH) {
            return content;
        }
        return content.substring(0, MAX_CONTENT_LENGTH);
    }
}
