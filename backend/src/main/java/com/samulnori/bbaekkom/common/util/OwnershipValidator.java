package com.samulnori.bbaekkom.common.util;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.repository.CharacterRepository;
import com.samulnori.bbaekkom.domain.chat.entity.ChatSession;
import com.samulnori.bbaekkom.domain.chat.repository.ChatSessionRepository;
import com.samulnori.bbaekkom.domain.profile.entity.Profile;
import com.samulnori.bbaekkom.domain.profile.repository.ProfileRepository;
import com.samulnori.bbaekkom.domain.report.entity.Report;
import com.samulnori.bbaekkom.domain.report.repository.ReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 리소스 소유권 검증 유틸.
 * 리소스가 없으면 NOT_FOUND, 소유자가 다르면 FORBIDDEN을 던집니다.
 */
@Component
@RequiredArgsConstructor
public class OwnershipValidator {

    private final ProfileRepository profileRepository;
    private final CharacterRepository characterRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final ReportRepository reportRepository;

    /**
     * 프로필이 해당 사용자 소유인지 검증합니다.
     * profileId가 URL에 포함된 경우 이 메서드 하나로 소유권 검증이 완료됩니다.
     *
     * @param profileId 검증할 프로필 ID
     * @param userId    인증된 사용자 ID
     * @return 소유권이 확인된 Profile 엔티티
     * @throws BbaekkomException PROFILE_NOT_FOUND, FORBIDDEN
     */
    public Profile validateProfileOwner(Long profileId, Long userId) {
        Profile profile = profileRepository.findByIdWithUser(profileId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.PROFILE_NOT_FOUND));

        if (!profile.getUser().getId().equals(userId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        return profile;
    }

    /**
     * 캐릭터가 해당 사용자 소유인지 검증합니다.
     * 캐릭터의 profileId를 통해 프로필 소유권 검증에 위임합니다.
     *
     * @param characterId 검증할 캐릭터 ID
     * @param userId      인증된 사용자 ID
     * @return 소유권이 확인된 Character 엔티티
     * @throws BbaekkomException CHARACTER_NOT_FOUND, FORBIDDEN
     */
    public Character validateCharacterOwner(Long characterId, Long userId) {
        Character character = characterRepository.findByIdWithProfile(characterId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND));

        validateProfileOwner(character.getProfile().getId(), userId);

        return character;
    }

    public Character validateCharacterOwnerInProfile(Long profileId, Long characterId, Long userId) {
        Character character = characterRepository.findByIdWithProfile(characterId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND));

        if (!character.getProfile().getId().equals(profileId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        if (!character.getProfile().getUser().getId().equals(userId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        return character;
    }

    /**
     * 채팅 세션이 해당 사용자 소유인지 검증합니다.
     * 세션의 캐릭터 → profileId를 통해 프로필 소유권 검증에 위임합니다.
     *
     * @param chatSessionId 검증할 채팅 세션 ID
     * @param userId        인증된 사용자 ID
     * @return 소유권이 확인된 ChatSession 엔티티
     * @throws BbaekkomException CHAT_SESSION_NOT_FOUND, FORBIDDEN
     */
    public ChatSession validateChatSessionOwner(Long chatSessionId, Long userId) {
        ChatSession chatSession = chatSessionRepository.findByIdWithProfile(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

        validateProfileOwner(chatSession.getCharacter().getProfile().getId(), userId);

        return chatSession;
    }

    public ChatSession validateChatSessionOwnerInProfile(Long profileId, Long chatSessionId, Long userId) {
        ChatSession chatSession = chatSessionRepository.findByIdWithProfile(chatSessionId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHAT_SESSION_NOT_FOUND));

        if (!chatSession.getCharacter().getProfile().getId().equals(profileId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        if (!chatSession.getCharacter().getProfile().getUser().getId().equals(userId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        return chatSession;
    }

    /**
     * 보고서가 해당 사용자 소유인지 검증합니다.
     * 보고서의 profileId를 통해 프로필 소유권 검증에 위임합니다.
     *
     * @param reportId 검증할 보고서 ID
     * @param userId   인증된 사용자 ID
     * @return 소유권이 확인된 Report 엔티티
     * @throws BbaekkomException REPORT_NOT_FOUND, FORBIDDEN
     */
    public Report validateReportOwner(Long reportId, Long userId) {
        Report report = reportRepository.findByIdWithProfile(reportId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.REPORT_NOT_FOUND));

        validateProfileOwner(report.getProfile().getId(), userId);

        return report;
    }
}
