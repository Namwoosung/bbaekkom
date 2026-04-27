package com.samulnori.bbaekkom.domain.character.service;

import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.character.dto.request.HiddenPromptCreateRequest;
import com.samulnori.bbaekkom.domain.character.dto.request.HiddenPromptUpdateRequest;
import com.samulnori.bbaekkom.domain.character.dto.response.HiddenPromptListResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.HiddenPromptSummaryResponse;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.entity.HiddenPrompt;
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

    private static final int MAX_PROMPT_COUNT = 10;

    /**
     * 특정 캐릭터의 히든 프롬프트를 수정합니다.
     *
     * @param characterId 캐릭터 ID
     * @param promptId 수정할 프롬프트 ID
     * @param request 수정 요청 정보
     * @return 수정된 히든 프롬프트 요약 정보
     * @throws BbaekkomException 캐릭터나 프롬프트가 없거나 권한이 없는 경우
     */
    @Transactional
    public HiddenPromptSummaryResponse updateHiddenPrompt(Long characterId, Long promptId, HiddenPromptUpdateRequest request) {
        // 1. 캐릭터 존재 확인
        if (!characterRepository.existsById(characterId)) {
            throw new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND);
        }

        // 2. 프롬프트 존재 및 소유권 확인
        HiddenPrompt hiddenPrompt = hiddenPromptRepository.findById(promptId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.HIDDEN_PROMPT_NOT_FOUND));

        if (!hiddenPrompt.getCharacter().getId().equals(characterId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        // 3. 수정
        hiddenPrompt.update(request.getPrompt());

        return HiddenPromptSummaryResponse.from(hiddenPrompt);
    }

    /**
     * 특정 캐릭터의 히든 프롬프트를 삭제합니다.
     *
     * @param characterId 캐릭터 ID
     * @param promptId 삭제할 프롬프트 ID
     * @throws BbaekkomException 캐릭터나 프롬프트가 없거나 권한이 없는 경우
     */
    @Transactional
    public void deleteHiddenPrompt(Long characterId, Long promptId) {
        // 1. 캐릭터 존재 확인
        if (!characterRepository.existsById(characterId)) {
            throw new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND);
        }

        // 2. 프롬프트 존재 및 소유권 확인
        HiddenPrompt hiddenPrompt = hiddenPromptRepository.findById(promptId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.HIDDEN_PROMPT_NOT_FOUND));

        if (!hiddenPrompt.getCharacter().getId().equals(characterId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        // 3. 삭제
        hiddenPromptRepository.delete(hiddenPrompt);
    }

    /**
     * 특정 캐릭터의 히든 프롬프트를 생성합니다.
     * 한 캐릭터당 최대 10개까지 생성 가능합니다.
     *
     * @param characterId 캐릭터 ID
     * @param request 생성 요청 정보
     * @return 생성된 히든 프롬프트 요약 정보
     * @throws BbaekkomException 캐릭터가 없거나 프롬프트 개수 제한을 초과한 경우
     */
    @Transactional
    public HiddenPromptSummaryResponse createHiddenPrompt(Long characterId, HiddenPromptCreateRequest request) {
        // 1. 캐릭터 존재 확인
        Character character = characterRepository.findById(characterId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND));

        // 2. 프롬프트 개수 제한 확인 (최대 10개)
        long currentCount = hiddenPromptRepository.countByCharacterId(characterId);
        if (currentCount >= MAX_PROMPT_COUNT) {
            throw new BbaekkomException(ErrorCode.HIDDEN_PROMPT_LIMIT_EXCEEDED);
        }

        // 3. 생성 및 저장
        HiddenPrompt hiddenPrompt = HiddenPrompt.create(character, request.getPrompt());
        HiddenPrompt savedPrompt = hiddenPromptRepository.save(hiddenPrompt);

        return HiddenPromptSummaryResponse.from(savedPrompt);
    }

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
