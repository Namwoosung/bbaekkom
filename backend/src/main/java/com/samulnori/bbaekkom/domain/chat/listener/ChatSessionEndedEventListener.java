package com.samulnori.bbaekkom.domain.chat.listener;

import com.samulnori.bbaekkom.domain.chat.event.ChatSessionEndedEvent;
import com.samulnori.bbaekkom.domain.chat.service.ChatSummaryProcessor;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class ChatSessionEndedEventListener {

    private final ChatSummaryProcessor chatSummaryProcessor;

    @Async("chatSummaryTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handle(ChatSessionEndedEvent event) {
        chatSummaryProcessor.process(event.chatSessionId());
    }
}
