package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.OwnershipValidator;
import com.samulnori.bbaekkom.common.util.SqidsUtils;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.repository.CharacterRepository;
import com.samulnori.bbaekkom.domain.chat.dto.request.ChatCreateRequest;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatCreateResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatEndResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatRecentTimerResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;

/**
 * 채팅(Chat) 도메인 비즈니스 로직 서비스.
 */
@Service
@Slf4j
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChatService {

    private static final int DEFAULT_REQUESTED_TIMER_MINUTES = 15;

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
    private final CharacterRepository characterRepository;
    private final ChatSseService chatSseService;
    private final SqidsUtils sqidsUtils;
    private final OwnershipValidator ownershipValidator;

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
    public ChatCreateResponse createChatSession(Long userId, ChatCreateRequest request) {
        // 1. 캐릭터 존재 여부 검증
        Character character = characterRepository.findByIdWithProfile(request.getCharacterId())
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND));

        // 2. 캐릭터 소유권 검증
        Long characterOwnerId = character.getProfile().getUser().getId();
        if (!characterOwnerId.equals(userId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        // 3. 대화 세션 엔티티 생성 및 저장
        ChatSession chatSession = ChatSession.create(character, request.getRequestedTimerMinutes());
        ChatSession savedSession = chatSessionRepository.save(chatSession);

        // 4. 저장된 PK를 Sqids로 난독화하여 응답 반환
        String encodedId = sqidsUtils.encode(savedSession.getId());

        return ChatCreateResponse.builder()
                .chatSessionId(encodedId)
                .build();
    }

    public ChatRecentTimerResponse getRecentTimer(Long userId, Long profileId) {
        ownershipValidator.validateProfileOwner(profileId, userId);

        Integer requestedTimerMinutes = chatSessionRepository
                .findRecentRequestedTimerMinutesByProfileId(profileId, PageRequest.of(0, 1))
                .stream()
                .findFirst()
                .orElse(DEFAULT_REQUESTED_TIMER_MINUTES);

        return ChatRecentTimerResponse.builder()
                .requestedTimerMinutes(requestedTimerMinutes)
                .build();
    }

    /**
     * 클라이언트가 전송한 음성 메시지를 접수합니다.
     *
     * @param userId           현재 로그인한 유저 ID
     * @param encodedSessionId 음성을 보낼 채팅 세션의 인코딩된 ID
     * @param audio            사용자 음성 파일
     * @param isInterrupted    캐릭터 응답 도중 사용자 발화가 끼어들었는지 여부
     * @throws BbaekkomException 세션이 존재하지 않을 경우 (CHAT_SESSION_NOT_FOUND)
     * @throws BbaekkomException 세션이 이미 종료된 경우 (CHAT_SESSION_ALREADY_ENDED)
     * @throws BbaekkomException 요청한 유저의 세션이 아닐 경우 (FORBIDDEN)
     * @throws BbaekkomException 음성 파일이 비어 있거나 지원하지 않는 형식일 경우
     */
    public void receiveVoiceMessage(
            Long userId,
            String encodedSessionId,
            MultipartFile audio,
            Boolean isInterrupted) {

        validateAudioFile(audio);

        if (isInterrupted == null) {
            throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
        }

        ChatSession chatSession = findOwnedActiveSession(userId, encodedSessionId);

        // TODO: FastAPI STT/LLM/TTS 파이프라인 연동 필요
        log.info(
                "음성 데이터 접수 - chatSessionId: {}, contentType: {}, size: {}, isInterrupted: {}",
                chatSession.getId(),
                audio.getContentType(),
                audio.getSize(),
                isInterrupted);
    }

    private ChatSession findOwnedActiveSession(Long userId, String encodedSessionId) {
        Long chatSessionId = sqidsUtils.decode(encodedSessionId);
        if (chatSessionId == null) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND);
        }

        ChatSession chatSession = chatSessionRepository.findByIdWithProfile(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

        if (!chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_ALREADY_ENDED);
        }

        Long ownerId = chatSession.getCharacter().getProfile().getUser().getId();
        if (!ownerId.equals(userId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        return chatSession;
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

    @Transactional
    public ChatEndResponse endChatSession(Long userId, String encodedSessionId) {
        ChatSession chatSession = findOwnedChatSession(userId, encodedSessionId);

        if (!chatSession.getIsActive()) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_ALREADY_ENDED);
        }

        chatSession.end();
        chatSseService.completeSession(chatSession.getId());

        return ChatEndResponse.builder()
                .chatSessionId(encodedSessionId)
                .actualDurationSeconds(chatSession.getActualDurationSeconds())
                .endedAt(chatSession.getEndedAt())
                .build();
    }

    private ChatSession findOwnedChatSession(Long userId, String encodedSessionId) {
        Long chatSessionId = sqidsUtils.decode(encodedSessionId);
        if (chatSessionId == null) {
            throw new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND);
        }

        ChatSession chatSession = chatSessionRepository.findByIdWithProfile(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

        Long ownerId = chatSession.getCharacter().getProfile().getUser().getId();
        if (!ownerId.equals(userId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        return chatSession;
    }
}
