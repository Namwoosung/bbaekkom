package com.samulnori.bbaekkom.domain.chat.client;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.samulnori.bbaekkom.common.dto.AiApiResponse;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiTalkRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.response.ChatAiMessageResponse;
import java.util.concurrent.TimeoutException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;

@Slf4j
@Component
public class ChatAiTalkHttpClient implements ChatAiTalkClient {

    private static final String TALK_URI = "/api/v1/chats/{chatSessionId}/talk";
    private static final String FILE_PART_NAME = "file";
    private static final String IS_INTERRUPTED_PART_NAME = "is_interrupted";
    private static final String REQUEST_PART_NAME = "request";
    private static final String DEFAULT_FILE_NAME = "audio.wav";
    private static final MediaType DEFAULT_CONTENT_TYPE = MediaType.APPLICATION_OCTET_STREAM;
    private static final ParameterizedTypeReference<AiApiResponse<ChatAiMessageResponse>> RESPONSE_TYPE =
            new ParameterizedTypeReference<>() {
            };

    private final WebClient aiWebClient;
    private final ObjectMapper objectMapper;

    public ChatAiTalkHttpClient(
            @Qualifier("aiWebClient") WebClient aiWebClient,
            ObjectMapper objectMapper) {
        this.aiWebClient = aiWebClient;
        this.objectMapper = objectMapper;
    }

    @Override
    public Mono<ChatAiMessageResponse> talk(ChatAiTalkRequest request) {
        return Mono.defer(() -> {
            MultipartBodyBuilder multipartBodyBuilder = new MultipartBodyBuilder();
            multipartBodyBuilder
                    .part(FILE_PART_NAME, createFileResource(request))
                    .filename(resolveFileName(request.getFileName()))
                    .contentType(resolveContentType(request.getContentType()));
            multipartBodyBuilder.part(IS_INTERRUPTED_PART_NAME, request.getIsInterrupted());
            multipartBodyBuilder.part(REQUEST_PART_NAME, serializeContext(request));

            return aiWebClient.post()
                    .uri(TALK_URI, request.getChatSessionId())
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .bodyValue(multipartBodyBuilder.build())
                    .retrieve()
                    .bodyToMono(RESPONSE_TYPE)
                    .map(this::resolveResponse);
        }).onErrorMap(this::mapException);
    }

    private ChatAiMessageResponse resolveResponse(AiApiResponse<ChatAiMessageResponse> response) {
        if (response == null || !response.isSuccess() || response.getData() == null) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        return response.getData();
    }

    private ByteArrayResource createFileResource(ChatAiTalkRequest request) {
        return new ByteArrayResource(request.getFileContent()) {
            @Override
            public String getFilename() {
                return resolveFileName(request.getFileName());
            }
        };
    }

    private String serializeContext(ChatAiTalkRequest request) {
        try {
            return objectMapper.writeValueAsString(request.getContext());
        } catch (JsonProcessingException e) {
            throw new BbaekkomException(ErrorCode.AI_CHAT_MESSAGE_PROCESSING_FAILED);
        }
    }

    private String resolveFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return DEFAULT_FILE_NAME;
        }
        return fileName;
    }

    private MediaType resolveContentType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return DEFAULT_CONTENT_TYPE;
        }
        return MediaType.parseMediaType(contentType);
    }

    private Throwable mapException(Throwable e) {
        if (e instanceof BbaekkomException) {
            return e;
        }
        if (e instanceof WebClientResponseException responseException) {
            log.warn(
                    "AI talk response error - status: {}, body: {}",
                    responseException.getStatusCode(),
                    responseException.getResponseBodyAsString());
            return new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        if (isTimeout(e)) {
            return new BbaekkomException(ErrorCode.AI_SERVER_TIMEOUT);
        }
        if (e instanceof WebClientRequestException) {
            return new BbaekkomException(ErrorCode.AI_SERVER_CONNECTION_FAILED);
        }
        return new BbaekkomException(ErrorCode.AI_CHAT_MESSAGE_PROCESSING_FAILED);
    }

    private boolean isTimeout(Throwable e) {
        Throwable current = e;
        while (current != null) {
            if (current instanceof TimeoutException) {
                return true;
            }
            current = current.getCause();
        }
        return false;
    }
}
