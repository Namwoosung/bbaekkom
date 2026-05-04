package com.samulnori.bbaekkom.domain.character.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.samulnori.bbaekkom.common.enums.Emotion;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.character.dto.response.CharacterFaceAssetsResponse;
import com.samulnori.bbaekkom.domain.character.dto.response.CharacterRenderResourceResponse;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.entity.Face;
import com.samulnori.bbaekkom.domain.character.repository.FaceRepository;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CharacterRenderResourceService {

    private static final Emotion DEFAULT_EMOTION = Emotion.HAPPY;

    private final FaceRepository faceRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public CharacterRenderResourceResponse getRenderResource(Character character) {
        List<Face> faces = faceRepository.findAllByFaceStyleId(character.getFaceStyle().getId());
        if (faces.isEmpty()) {
            throw new BbaekkomException(ErrorCode.FACE_ASSET_NOT_FOUND);
        }

        boolean hasDefaultEmotion = faces.stream()
                .anyMatch(face -> DEFAULT_EMOTION == face.getEmotion());
        if (!hasDefaultEmotion) {
            throw new BbaekkomException(ErrorCode.FACE_ASSET_NOT_FOUND);
        }

        List<CharacterFaceAssetsResponse> faceAssets = faces.stream()
                .sorted(Comparator.comparingInt(face -> face.getEmotion().ordinal()))
                .map(face -> CharacterFaceAssetsResponse.of(face, parseJson(face.getPartMetadata())))
                .toList();

        return CharacterRenderResourceResponse.of(
                character,
                DEFAULT_EMOTION,
                parseJson(character.getFacePosition()),
                faceAssets);
    }

    private JsonNode parseJson(String json) {
        if (json == null || json.isBlank()) {
            throw new BbaekkomException(ErrorCode.FACE_ASSET_NOT_FOUND);
        }

        try {
            return objectMapper.readTree(json);
        } catch (JsonProcessingException e) {
            throw new BbaekkomException(ErrorCode.FACE_ASSET_NOT_FOUND);
        }
    }
}
