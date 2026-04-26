package com.samulnori.bbaekkom.domain.character.service;

import com.samulnori.bbaekkom.common.dto.PageResponse;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.character.dto.response.CharacterDetailResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.CharacterListResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.CharacterSummaryResponse;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.repository.CharacterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CharacterService {

    private final CharacterRepository characterRepository;

    /**
     * 특정 프로필의 캐릭터 목록을 페이징하여 조회합니다.
     *
     * @param profileId 조회할 프로필 ID
     * @param pageable 페이징 정보 (page, size, sort)
     * @return 페이징 처리된 캐릭터 목록 응답 (PageResponse 활용)
     */
    public PageResponse<CharacterSummaryResponse> getCharacterList(Long profileId, Pageable pageable) {
        Page<Character> characterPage = characterRepository.findAllByProfileId(profileId, pageable);
        
        // 도메인 유틸리티 클래스를 통해 공통 PageResponse 생성
        return CharacterListResponse.from(characterPage);
    }

    /**
     * 캐릭터 상세 정보를 조회합니다.
     *
     * @param profileId 프로필 ID
     * @param characterId 조회할 캐릭터 ID
     * @return 캐릭터 상세 정보
     * @throws BbaekkomException 캐릭터를 찾을 수 없거나 권한이 없는 경우
     */
    public CharacterDetailResponse getCharacterDetail(Long profileId, Long characterId) {
        Character character = characterRepository.findById(characterId)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.CHARACTER_NOT_FOUND));

        // 비즈니스 로직: 해당 캐릭터가 요청한 프로필의 소유인지 검증
        if (!character.getProfile().getId().equals(profileId)) {
            throw new BbaekkomException(ErrorCode.FORBIDDEN);
        }

        return CharacterDetailResponse.from(character);
    }
}
