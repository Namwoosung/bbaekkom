package com.samulnori.bbaekkom.domain.chat.client.dto.response;

import com.fasterxml.jackson.annotation.JsonAutoDetect;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@JsonIgnoreProperties(ignoreUnknown = true)
@JsonAutoDetect(fieldVisibility = JsonAutoDetect.Visibility.ANY)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ChatAiAssistantMessageResponse {

    private String text;

    @JsonProperty("display_text")
    private String displayText;

    @JsonProperty("tts_text")
    private String ttsText;

    private String emotion;
    private String animation;
    private ChatAiTtsResponse tts;
}
