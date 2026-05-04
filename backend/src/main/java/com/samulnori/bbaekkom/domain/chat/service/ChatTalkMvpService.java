package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.common.util.SqidsUtils;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiTalkContextRequest;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiTalkRequest;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import java.io.IOException;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChatTalkMvpService {

    private static final String DEFAULT_AUDIO_FILE_NAME = "audio.wav";
    private static final Set<String> SUPPORTED_AUDIO_CONTENT_TYPES = Set.of(
            "application/octet-stream",
            "audio/wav",
            "audio/x-wav",
            "audio/wave",
            "audio/vnd.wave",
            "audio/mpeg",
            "audio/mp3",
            "audio/mp4",
            "audio/aac",
            "audio/webm",
            "audio/ogg",
            "audio/x-m4a",
            "audio/3gpp",
            "audio/3gpp2",
            "audio/amr"
    );

    private final SqidsUtils sqidsUtils;
    private final OwnershipValidator ownershipValidator;
    private final ChatAiTalkContextAssembler chatAiTalkContextAssembler;
    private final ChatAiTalkMessageDispatcher chatAiTalkMessageDispatcher;

    public void dispatchTalkMessage(
            Long userId,
            Long profileId,
            String encodedSessionId,
            MultipartFile audio,
            Boolean isInterrupted) {

        validateAudioFile(audio);
        if (isInterrupted == null) {
            throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
        }

        ChatSession chatSession = findOwnedActiveSession(userId, profileId, encodedSessionId);
        ChatAiTalkContextRequest context = chatAiTalkContextAssembler.assemble(chatSession);
        ChatAiTalkRequest request = createTalkRequest(chatSession.getId(), audio, isInterrupted, context);

        chatAiTalkMessageDispatcher.dispatch(request);

        log.info(
                "Chat talk message accepted - chatSessionId: {}, contentType: {}, size: {}, isInterrupted: {}",
                chatSession.getId(),
                audio.getContentType(),
                audio.getSize(),
                isInterrupted);
    }

    private ChatSession findOwnedActiveSession(Long userId, Long profileId, String encodedSessionId) {
        Long chatSessionId = sqidsUtils.decode(encodedSessionId);
        if (chatSessionId == null) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND);
        }

        ChatSession chatSession = ownershipValidator.validateChatSessionOwnerInProfile(profileId, chatSessionId, userId);
        if (!chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_ALREADY_ENDED);
        }
        return chatSession;
    }

    private ChatAiTalkRequest createTalkRequest(
            Long chatSessionId,
            MultipartFile audio,
            Boolean isInterrupted,
            ChatAiTalkContextRequest context) {
        try {
            return ChatAiTalkRequest.builder()
                    .chatSessionId(chatSessionId)
                    .fileContent(audio.getBytes())
                    .fileName(resolveFileName(audio.getOriginalFilename()))
                    .contentType(normalizeContentType(audio.getContentType()))
                    .isInterrupted(isInterrupted)
                    .context(context)
                    .build();
        } catch (IOException e) {
            throw new BbaekkomException(ErrorCode.CHAT_AUDIO_FILE_READ_FAILED);
        }
    }

    private void validateAudioFile(MultipartFile audio) {
        if (audio == null || audio.isEmpty()) {
            throw new BbaekkomException(ErrorCode.CHAT_AUDIO_FILE_REQUIRED);
        }

        String contentType = normalizeContentType(audio.getContentType());
        if (contentType == null || !SUPPORTED_AUDIO_CONTENT_TYPES.contains(contentType)) {
            throw new BbaekkomException(ErrorCode.UNSUPPORTED_AUDIO_CONTENT_TYPE);
        }
    }

    private String normalizeContentType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return null;
        }
        return contentType.split(";")[0].trim().toLowerCase();
    }

    private String resolveFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return DEFAULT_AUDIO_FILE_NAME;
        }
        return fileName;
    }
}
