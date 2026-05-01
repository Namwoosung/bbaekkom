package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiAssistantMessageResponse;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiUserMessageResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatMessageRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ChatMessagePersistenceService {

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;

    @Transactional
    public ChatPersistedMessageResult saveAiProcessedMessages(
            @NonNull Long chatSessionId,
            @NonNull Boolean isInterrupted,
            @NonNull ChatAiMessageResponse response) {

        String userText = extractUserText(response);
        String assistantText = extractAssistantText(response);
        validateMessageTexts(userText, assistantText);

        ChatSession chatSession = chatSessionRepository.findById(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

        ChatMessage userMessage = Objects.requireNonNull(
                ChatMessage.createUserMessage(
                        chatSession,
                        userText,
                        isInterrupted));
        ChatMessage systemMessage = Objects.requireNonNull(
                ChatMessage.createSystemMessage(
                        chatSession,
                        assistantText,
                        extractResponseLatencyMs(response)));

        ChatMessage savedUserMessage = chatMessageRepository.save(userMessage);
        ChatMessage savedSystemMessage = chatMessageRepository.save(systemMessage);

        return ChatPersistedMessageResult.builder()
                .userMessage(savedUserMessage)
                .systemMessage(savedSystemMessage)
                .build();
    }

    private String extractUserText(ChatAiMessageResponse response) {
        if (response == null) {
            return null;
        }

        ChatAiUserMessageResponse user = response.getUser();
        if (user == null) {
            return null;
        }
        return user.getText();
    }

    private String extractAssistantText(ChatAiMessageResponse response) {
        if (response == null) {
            return null;
        }

        ChatAiAssistantMessageResponse assistant = response.getResponse();
        if (assistant == null) {
            return null;
        }
        return assistant.getText();
    }

    private void validateMessageTexts(String userText, String assistantText) {
        if (isBlank(userText) || isBlank(assistantText)) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private Integer extractResponseLatencyMs(ChatAiMessageResponse response) {
        if (response == null || response.getMetrics() == null) {
            return null;
        }
        return response.getMetrics().getLatencyMs();
    }
}
