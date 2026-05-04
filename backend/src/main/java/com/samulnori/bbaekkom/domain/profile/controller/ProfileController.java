package com.samulnori.bbaekkom.domain.profile.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.profile.dto.request.CreateProfileRequest;
import com.samulnori.bbaekkom.domain.profile.dto.request.UpdateProfileRequest;
import com.samulnori.bbaekkom.domain.profile.dto.response.CreateProfileResponse;
import com.samulnori.bbaekkom.domain.profile.dto.response.ProfileResponse;
import com.samulnori.bbaekkom.domain.profile.dto.response.SelectProfileResponse;
import com.samulnori.bbaekkom.domain.profile.service.ProfileService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 프로필 관리 API 컨트롤러.
 */
@RestController
@RequestMapping("/api/v1/profiles")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    /**
     * 프로필 목록 조회
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<ProfileResponse>>> getProfiles(
            @AuthenticationPrincipal Long userId) {
        List<ProfileResponse> responses = profileService.getProfiles(userId);
        return ResponseEntity.ok(ApiResponse.success(200, "프로필 목록 조회 성공", responses));
    }

    /**
     * 프로필 생성
     */
    @PostMapping
    public ResponseEntity<ApiResponse<CreateProfileResponse>> createProfile(
            @AuthenticationPrincipal Long userId,
            @RequestBody @Valid CreateProfileRequest request) {
        CreateProfileResponse response = profileService.createProfile(userId, request);
        return ResponseEntity.status(201).body(ApiResponse.success(201, "프로필 생성 성공", response));
    }

    /**
     * 프로필 상세 조회
     */
    @GetMapping("/{profile_id}")
    public ResponseEntity<ApiResponse<ProfileResponse>> getProfile(
            @AuthenticationPrincipal Long userId,
            @PathVariable("profile_id") Long profileId) {
        ProfileResponse response = profileService.getProfile(userId, profileId);
        return ResponseEntity.ok(ApiResponse.success(200, "프로필 상세 조회 성공", response));
    }

    /**
     * 프로필 수정
     */
    @PatchMapping("/{profile_id}")
    public ResponseEntity<ApiResponse<ProfileResponse>> updateProfile(
            @AuthenticationPrincipal Long userId,
            @PathVariable("profile_id") Long profileId,
            @RequestBody @Valid UpdateProfileRequest request) {
        ProfileResponse response = profileService.updateProfile(userId, profileId, request);
        return ResponseEntity.ok(ApiResponse.success(200, "프로필 수정 성공", response));
    }

    /**
     * 프로필 삭제
     */
    @DeleteMapping("/{profile_id}")
    public ResponseEntity<ApiResponse<Void>> deleteProfile(
            @AuthenticationPrincipal Long userId,
            @PathVariable("profile_id") Long profileId) {
        profileService.deleteProfile(userId, profileId);
        return ResponseEntity.ok(ApiResponse.success(200, "프로필 삭제 성공"));
    }

    /**
     * 프로필 선택
     */
    @PostMapping("/{profile_id}/select")
    public ResponseEntity<ApiResponse<SelectProfileResponse>> selectProfile(
            @AuthenticationPrincipal Long userId,
            @PathVariable("profile_id") Long profileId) {
        SelectProfileResponse response = profileService.selectProfile(userId, profileId);
        return ResponseEntity.ok(ApiResponse.success(200, "프로필이 선택되었습니다.", response));
    }
}
