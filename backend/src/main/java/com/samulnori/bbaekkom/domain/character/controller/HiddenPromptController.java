package com.samulnori.bbaekkom.domain.character.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.character.dto.request.HiddenPromptCreateRequest;
import com.samulnori.bbaekkom.domain.character.dto.request.HiddenPromptUpdateRequest;
import com.samulnori.bbaekkom.domain.character.dto.response.HiddenPromptListResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.HiddenPromptSummaryResponse;
import com.samulnori.bbaekkom.domain.character.service.HiddenPromptService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/characters")
@Validated
public class HiddenPromptController {

    private final HiddenPromptService hiddenPromptService;

    /**
     * 히든 프롬프트 삭제 API
     *
     * @param characterId 캐릭터 ID
     * @param promptId 프롬프트 ID
     * @return 삭제 결과 응답
     */
    @DeleteMapping("/{character_id}/prompts/{prompt_id}")
    public ResponseEntity<ApiResponse<Void>> deleteHiddenPrompt(
            @PathVariable("character_id") Long characterId,
            @PathVariable("prompt_id") Long promptId) {

        // TODO: JWT 구현 완료 후 실제 권한 검증 로직 추가 필요

        hiddenPromptService.deleteHiddenPrompt(characterId, promptId);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "히든 프롬프트 삭제 성공",
                        null));
    }

    /**
     * 히든 프롬프트 수정 API
     *
     * @param characterId 캐릭터 ID
     * @param promptId 프롬프트 ID
     * @param request 수정 요청 정보
     * @return 수정된 히든 프롬프트 요약 정보 응답
     */
    @PutMapping("/{character_id}/prompts/{prompt_id}")
    public ResponseEntity<ApiResponse<HiddenPromptSummaryResponse>> updateHiddenPrompt(
            @PathVariable("character_id") Long characterId,
            @PathVariable("prompt_id") Long promptId,
            @RequestBody @Valid HiddenPromptUpdateRequest request) {

        // TODO: JWT 구현 완료 후 실제 권한 검증 로직 추가 필요

        HiddenPromptSummaryResponse response = hiddenPromptService.updateHiddenPrompt(characterId, promptId, request);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "히든 프롬프트 수정 성공",
                        response));
    }

    /**
     * 히든 프롬프트 생성 API
     * 한 캐릭터당 최대 10개까지 생성 가능합니다.
     *
     * @param characterId 캐릭터 ID
     * @param request 생성 요청 정보
     * @return 생성된 히든 프롬프트 요약 정보 응답
     */
    @PostMapping("/{character_id}/prompts")
    public ResponseEntity<ApiResponse<HiddenPromptSummaryResponse>> createHiddenPrompt(
            @PathVariable("character_id") Long characterId,
            @RequestBody @Valid HiddenPromptCreateRequest request) {

        // TODO: JWT 구현 완료 후 실제 권한 검증 로직 추가 필요

        HiddenPromptSummaryResponse response = hiddenPromptService.createHiddenPrompt(characterId, request);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "히든 프롬프트 생성 성공",
                        response));
    }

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
