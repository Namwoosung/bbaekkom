package com.samulnori.bbaekkom.domain.character.controller;

import com.samulnori.bbaekkom.common.dto.ApiResponse;
import com.samulnori.bbaekkom.domain.character.service.FaceAssetImportService;
import com.samulnori.bbaekkom.domain.character.service.FaceAssetImportService.FaceAssetImportResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/admin/face-assets")
public class FaceAssetImportController {

    private final FaceAssetImportService faceAssetImportService;

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<FaceAssetImportResponse>> importFaceAssets(
            @RequestParam("file") MultipartFile file) {

        FaceAssetImportResponse response = faceAssetImportService.importZip(file);

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(ApiResponse.success(
                        HttpStatus.OK.value(),
                        "얼굴 표정 에셋 import 성공",
                        response));
    }
}
