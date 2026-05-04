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
public class ChatAiTtsResponse {

    @JsonProperty("content_type")
    private String contentType;
    private String encoding;

    @JsonProperty("sample_rate_hertz")
    private Integer sampleRateHertz;

    private String base64;
}
