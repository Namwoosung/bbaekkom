package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.common.util.SqidsUtils;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.service.CharacterRenderResourceService;
import com.samulnori.bbaekkom.domain.chat.client.dto.request.ChatAiMessageRequest;
import com.samulnori.bbaekkom.domain.chat.dto.request.ChatCreateRequest;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatCreateResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatEndResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatMessageListResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatMessageResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatRecentTimerResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatReportDetailResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatMessage;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.event.ChatSessionEndedEvent;
import com.samulnori.bbaekkom.domain.chat.repository.ChatMessageRepository;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * 채팅(Chat) 도메인 비즈니스 로직 서비스.
 */
@Service
@Slf4j
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChatService {

    private static final int DEFAULT_REQUESTED_TIMER_MINUTES = 15;
    private static final int CHAT_MESSAGE_PAGE_EXTRA_SIZE = 1;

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

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatSseService chatSseService;
    private final ChatAiMessageDispatcher chatAiMessageDispatcher;
    private final SqidsUtils sqidsUtils;
    private final OwnershipValidator ownershipValidator;
    private final ApplicationEventPublisher eventPublisher;
    private final CharacterRenderResourceService characterRenderResourceService;

    /**
     * 대화 세션을 생성합니다.
     * 존재하지 않는 캐릭터이거나, 요청한 유저 소유가 아닌 캐릭터일 경우 예외를 발생시킵니다.
     *
     * @param userId  현재 로그인한 유저의 ID
     * @param request 대화 세션 생성 요청 DTO (characterId, requestedTimerMinutes)
     * @return 생성된 대화 세션의 난독화된 ID를 담은 응답 DTO
     * @throws BbaekkomException 캐릭터가 존재하지 않을 경우 (CHARACTER_NOT_FOUND)
     * @throws BbaekkomException 요청한 유저의 캐릭터가 아닐 경우 (FORBIDDEN)
     */
    @Transactional
    public ChatCreateResponse createChatSession(Long userId, Long profileId, ChatCreateRequest request) {
        Character character = ownershipValidator.validateCharacterOwnerInProfile(
                profileId,
                request.getCharacterId(),
                userId);

        ChatSession chatSession = ChatSession.create(character, request.getRequestedTimerMinutes());
        ChatSession savedSession = chatSessionRepository.save(chatSession);

        String encodedId = sqidsUtils.encode(savedSession.getId());

        return ChatCreateResponse.builder()
                .chatSessionId(encodedId)
                .character(characterRenderResourceService.getRenderResource(savedSession.getCharacter()))
                .build();
    }

    public ChatRecentTimerResponse getRecentTimer(Long userId, Long profileId) {
        ownershipValidator.validateProfileOwner(profileId, userId);

        Integer requestedTimerMinutes = chatSessionRepository
                .findRequestedTimerMinutesByProfileIdOrderByStartedAtDesc(profileId, PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .orElse(DEFAULT_REQUESTED_TIMER_MINUTES);

        return ChatRecentTimerResponse.builder()
                .requestedTimerMinutes(requestedTimerMinutes)
                .build();
    }

    public ChatMessageListResponse getChatMessages(
            Long userId,
            Long profileId,
            String encodedSessionId,
            Long cursor,
            int size) {

        ChatSession chatSession = findOwnedChatSession(userId, profileId, encodedSessionId);

        List<ChatMessage> queriedMessages = chatMessageRepository.findMessagesBeforeCursor(
                chatSession.getId(),
                cursor,
                PageRequest.of(0, size + CHAT_MESSAGE_PAGE_EXTRA_SIZE));

        boolean hasNext = queriedMessages.size() > size;
        List<ChatMessage> pageMessages = new ArrayList<>(
                hasNext ? queriedMessages.subList(0, size) : queriedMessages);
        Collections.reverse(pageMessages);

        Long nextCursor = hasNext && !pageMessages.isEmpty() ? pageMessages.getFirst().getId() : null;
        List<ChatMessageResponse> messages = pageMessages.stream()
                .map(ChatMessageResponse::from)
                .toList();

        return ChatMessageListResponse.builder()
                .chatSessionId(encodedSessionId)
                .messages(messages)
                .hasNext(hasNext)
                .nextCursor(nextCursor)
                .build();
    }

    public ChatReportDetailResponse getChatReportDetail(
            Long userId,
            Long profileId,
            String encodedSessionId) {

        ChatSession chatSession = findOwnedChatSession(userId, profileId, encodedSessionId);
        if (chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_REPORT_NOT_READY);
        }

        return ChatReportDetailResponse.from(profileId, encodedSessionId, chatSession);
    }

    public void dispatchVoiceMessageToAi(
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
        ChatAiMessageRequest aiMessageRequest = createAiMessageRequest(audio);

        // TODO. STT/AI 응답 메시지 저장 로직 추가 시 저장 범위에 맞는 @Transactional 경계를 명시한다.
        chatAiMessageDispatcher.dispatch(chatSession.getId(), aiMessageRequest, isInterrupted);

        log.info(
                "Chat voice message accepted - chatSessionId: {}, contentType: {}, size: {}, isInterrupted: {}",
                chatSession.getId(),
                audio.getContentType(),
                audio.getSize(),
                isInterrupted);
    }

    @Transactional
    public ChatEndResponse endChatSession(Long userId, Long profileId, String encodedSessionId) {
        ChatSession chatSession = findOwnedChatSession(userId, profileId, encodedSessionId);

        if (!chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_ALREADY_ENDED);
        }

        chatSession.end();
        chatSseService.completeSession(chatSession.getId());
        eventPublisher.publishEvent(new ChatSessionEndedEvent(chatSession.getId()));

        return ChatEndResponse.builder()
                .chatSessionId(encodedSessionId)
                .actualDurationSeconds(chatSession.getActualDurationSeconds())
                .endedAt(chatSession.getEndedAt())
                .build();
    }

    private ChatSession findOwnedActiveSession(Long userId, Long profileId, String encodedSessionId) {
        ChatSession chatSession = findOwnedChatSession(userId, profileId, encodedSessionId);
        if (!chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_ALREADY_ENDED);
        }
        return chatSession;
    }

    private ChatSession findOwnedChatSession(Long userId, Long profileId, String encodedSessionId) {
        Long chatSessionId = sqidsUtils.decode(encodedSessionId);
        
        log.debug("Finding owned chat session - userId: {}, profileId: {}, encodedSessionId: {}, decodedSessionId: {}", 
                userId, profileId, encodedSessionId, chatSessionId);

        if (chatSessionId == null) {
            log.warn("Failed to decode chat session ID - encodedSessionId: {}", encodedSessionId);
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND);
        }

        try {
            return ownershipValidator.validateChatSessionOwnerInProfile(profileId, chatSessionId, userId);
        } catch (BbaekkomException e) {
            log.warn("Ownership validation failed or session not found - userId: {}, profileId: {}, chatSessionId: {}, errorCode: {}", 
                    userId, profileId, chatSessionId, e.getErrorCode());
            throw e;
        }
    }

    private ChatAiMessageRequest createAiMessageRequest(MultipartFile audio) {
        try {
            return ChatAiMessageRequest.builder()
                    .fileContent(audio.getBytes())
                    .fileName(resolveFileName(audio.getOriginalFilename()))
                    .contentType(normalizeContentType(audio.getContentType()))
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
