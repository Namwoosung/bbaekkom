package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ChatSummaryPersistenceService {

    private final ChatSessionRepository chatSessionRepository;

    @Transactional
    public void saveConversationSummary(Long chatSessionId, String conversationSummary) {
        ChatSession chatSession = chatSessionRepository.findById(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));
        chatSession.updateConversationSummary(conversationSummary);
    }
}
