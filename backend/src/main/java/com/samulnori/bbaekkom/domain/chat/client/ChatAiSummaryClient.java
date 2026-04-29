package com.samulnori.bbaekkom.domain.chat.client;

import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiSummaryRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiSummaryResponse;

public interface ChatAiSummaryClient {

    ChatAiSummaryResponse summarize(ChatAiSummaryRequest request);
}
