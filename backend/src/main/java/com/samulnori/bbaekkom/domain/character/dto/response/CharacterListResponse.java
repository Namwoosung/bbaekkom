package com.samulnori.bbaekkom.domain.character.dto.response;

import com.samulnori.bbaekkom.common.dto.PageResponse;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import org.springframework.data.domain.Page;

/**
 * 캐릭터 목록 응답을 생성하는 유틸리티 클래스입니다.
 * 공통 규격인 PageResponse를 활용합니다.
 */
public class CharacterListResponse {

    /**
     * Entity Page를 받아 공통 규격인 PageResponse로 변환합니다.
     * 
     * @param characterPage 캐릭터 엔티티 페이징 객체
     * @return 캐릭터 요약 정보가 담긴 공통 페이지 응답 객체
     */
    public static PageResponse<CharacterSummaryResponse> from(Page<Character> characterPage) {
        // 공통 DTO의 of 메서드를 활용하여 깔끔하게 생성
        return PageResponse.of(characterPage.map(CharacterSummaryResponse::from));
    }
}
