package com.samulnori.bbaekkom.domain.character.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.CharacterListResponse;
import com.samulnori.bbaekkom.domain.character.service.CharacterListService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/profiles")
public class CharacterListController {

    private final CharacterListService characterListService;

    @GetMapping("/{profile_id}/characters")
    public ResponseEntity<ApiResponse<CharacterListResponse>> getCharacterList(
            @PathVariable("profile_id") Long profileId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "30") int size) {

        // TODO: JWT 구현 완료 후 아래 로직 추가 필요
        // 1. 로그인한 회원(UserId)이 해당 프로필(profile_id)의 소유자인지 검증하는 로직
        // 2. 권한이 없는 경우 예외 처리

        // 정렬 기준 고정: last_chat_at 내림차순
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "lastChatAt"));

        CharacterListResponse response = characterListService.getCharacterList(profileId, pageable);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "캐릭터 목록 조회 성공",
                        response));
    }
}
