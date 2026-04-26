package com.samulnori.bbaekkom.domain.character.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.HiddenPromptListResponse;
import com.samulnori.bbaekkom.domain.character.service.HiddenPromptService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/characters")
@Validated
public class HiddenPromptController {

    private final HiddenPromptService hiddenPromptService;

    /**
     * 히든 프롬프트 목록 조회 API
     *
     * @param characterId 캐릭터 ID
     * @return 히든 프롬프트 목록 응답
     */
    @GetMapping("/{character_id}/prompts")
    public ResponseEntity<ApiResponse<HiddenPromptListResponse>> getHiddenPromptList(
            @PathVariable("character_id") Long characterId) {

        // TODO: JWT 구현 완료 후 실제 권한 검증 로직 추가 필요

        HiddenPromptListResponse response = hiddenPromptService.getHiddenPromptList(characterId);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "히든 프롬프트 목록 조회 성공",
                        response));
    }
}
