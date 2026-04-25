package com.samulnori.bbaekkom.domain.chat.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.common.util.SqidsUtils;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.repository.CharacterRepository;
import com.samulnori.bbaekkom.domain.chat.dto.request.ChatCreateRequest;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatCreateResponse;
import com.samulnori.bbaekkom.domain.chat.dto.response.ChatEndResponse;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 채팅(Chat) 도메인 비즈니스 로직 서비스.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ChatService {

    private final ChatSessionRepository chatSessionRepository;
    private final CharacterRepository characterRepository;
    private final ChatSseService chatSseService;
    private final SqidsUtils sqidsUtils;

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
        // 1. 캐릭터 존재 여부 검증 (최적화: JOIN FETCH로 Profile까지 한 번에 로드)
        Character character = characterRepository.findByIdWithProfile(request.getCharacterId())
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND));

        // 2. 캐릭터 소유권 검증 (character → profile → user 체인으로 확인)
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
