package com.samulnori.bbaekkom.domain.character.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.character.dto.response.HiddenPromptListResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.HiddenPromptSummaryResponse;
import com.samulnori.bbaekkom.domain.character.repository.CharacterRepository;
import com.samulnori.bbaekkom.domain.character.repository.HiddenPromptRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HiddenPromptService {

    private final CharacterRepository characterRepository;
    private final HiddenPromptRepository hiddenPromptRepository;

    /**
     * 특정 캐릭터의 히든 프롬프트 목록을 조회합니다.
     *
     * @param characterId 캐릭터 ID
     * @return 히든 프롬프트 목록 응답
     * @throws BbaekkomException 캐릭터가 존재하지 않는 경우
     */
    public HiddenPromptListResponse getHiddenPromptList(Long characterId) {
        // 캐릭터 존재 여부 확인
        if (!characterRepository.existsById(characterId)) {
            throw new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND);
        }

        List<HiddenPromptSummaryResponse> prompts = hiddenPromptRepository.findAllByCharacterId(characterId).stream()
                .map(HiddenPromptSummaryResponse::from)
                .toList();

        return HiddenPromptListResponse.of(prompts);
    }
}
