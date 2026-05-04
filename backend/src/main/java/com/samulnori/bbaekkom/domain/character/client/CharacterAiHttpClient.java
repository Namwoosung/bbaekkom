package com.samulnori.bbaekkom.domain.character.client;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.samulnori.bbaekkom.common.dto.AiApiResponse;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.character.client.dto.request.CharacterAiGenerateRequest;
import com.samulnori.bbaekkom.domain.character.client.dto.request.CharacterAiPersonalityRequest;
import com.samulnori.bbaekkom.domain.character.client.dto.response.CharacterAiGenerateResponse;
import java.util.List;
import java.util.concurrent.TimeoutException;
import lombok.Builder;
import lombok.Getter;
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

@Slf4j
@Component
public class CharacterAiHttpClient implements CharacterAiClient {

    private static final String CHARACTER_GENERATE_URI = "/api/v1/characters/generate";
    private static final String IMAGE_PART_NAME = "image";
    private static final String REQUEST_PART_NAME = "request";
    private static final String DEFAULT_FILE_NAME = "cutout-image.png";
    private static final MediaType DEFAULT_CONTENT_TYPE = MediaType.IMAGE_PNG;
    private static final ParameterizedTypeReference<AiApiResponse<CharacterAiGenerateResponse>> RESPONSE_TYPE =
            new ParameterizedTypeReference<>() {
            };

    private final WebClient aiWebClient;
    private final ObjectMapper objectMapper;

    public CharacterAiHttpClient(
            @Qualifier("aiWebClient") WebClient aiWebClient,
            ObjectMapper objectMapper) {
        this.aiWebClient = aiWebClient;
        this.objectMapper = objectMapper;
    }

    @Override
    public CharacterAiGenerateResponse generateCharacter(CharacterAiGenerateRequest request) {
        try {
            MultipartBodyBuilder multipartBodyBuilder = new MultipartBodyBuilder();
            multipartBodyBuilder
                    .part(IMAGE_PART_NAME, createImageResource(request))
                    .filename(resolveFileName(request.getFileName()))
                    .contentType(resolveContentType(request.getContentType()));
            multipartBodyBuilder
                    .part(REQUEST_PART_NAME, createRequestJson(request))
                    .contentType(MediaType.APPLICATION_JSON);

            AiApiResponse<CharacterAiGenerateResponse> response = aiWebClient.post()
                    .uri(CHARACTER_GENERATE_URI)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .bodyValue(multipartBodyBuilder.build())
                    .retrieve()
                    .bodyToMono(RESPONSE_TYPE)
                    .block();

            return resolveResponse(response);
        } catch (RuntimeException e) {
            throw mapException(e);
        }
    }

    private CharacterAiGenerateResponse resolveResponse(AiApiResponse<CharacterAiGenerateResponse> response) {
        if (response == null || !response.isSuccess() || response.getData() == null) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }
        return response.getData();
    }

    private ByteArrayResource createImageResource(CharacterAiGenerateRequest request) {
        return new ByteArrayResource(request.getImageContent()) {
            @Override
            public String getFilename() {
                return resolveFileName(request.getFileName());
            }
        };
    }

    private String createRequestJson(CharacterAiGenerateRequest request) {
        try {
            return objectMapper.writeValueAsString(CharacterAiGeneratePayload.builder()
                    .objectName(request.getObjectName())
                    .availablePersonalities(request.getAvailablePersonalities())
                    .build());
        } catch (JsonProcessingException e) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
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

    private BbaekkomException mapException(Throwable e) {
        if (e instanceof BbaekkomException bbaekkomException) {
            return bbaekkomException;
        }
        if (e instanceof WebClientResponseException responseException) {
            log.warn(
                    "AI character generation response error - status: {}, body: {}",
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
        return new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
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

    @Getter
    @Builder
    private static class CharacterAiGeneratePayload {
        private final String objectName;
        private final List<CharacterAiPersonalityRequest> availablePersonalities;
    }
}
