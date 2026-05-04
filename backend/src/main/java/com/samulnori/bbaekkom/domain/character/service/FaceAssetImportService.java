package com.samulnori.bbaekkom.domain.character.service;

import com.amazonaws.services.s3.AmazonS3;
import com.amazonaws.services.s3.model.ObjectMetadata;
import com.amazonaws.services.s3.model.PutObjectRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.samulnori.bbaekkom.common.enums.Emotion;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import lombok.Builder;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class FaceAssetImportService {

    private static final String S3_KEY_PREFIX = "faces";
    private static final Map<String, String> PART_COLUMNS = Map.of(
            "leftEye", "left_eye_url",
            "rightEye", "right_eye_url",
            "nose", "nose_url",
            "mouth", "mouth_url");

    private final AmazonS3 amazonS3;
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    @Value("${cloud.aws.s3.bucket}")
    private String bucket;

    @Transactional
    public FaceAssetImportResponse importZip(MultipartFile file) {
        Map<String, byte[]> entries = readZipEntries(file);
        List<ImportedFaceAsset> imported = new ArrayList<>();

        for (Map.Entry<String, byte[]> entry : entries.entrySet()) {
            if (!entry.getKey().endsWith(".face.json")) {
                continue;
            }
            imported.add(importFaceMetadata(entry.getKey(), entry.getValue(), entries));
        }

        return FaceAssetImportResponse.builder()
                .importedCount(imported.size())
                .faces(imported)
                .build();
    }

    private ImportedFaceAsset importFaceMetadata(
            String metadataPath,
            byte[] metadataBytes,
            Map<String, byte[]> entries) {
        try {
            String metadataJson = new String(metadataBytes, StandardCharsets.UTF_8);
            JsonNode metadata = objectMapper.readTree(metadataJson);
            String fileStem = fileStem(fileName(metadataPath));
            String personality = resolvePersonality(fileStem);
            Emotion emotion = resolveEmotion(fileStem, personality);
            Long faceStyleId = resolveFaceStyleId(personality);
            String styleCode = resolveStyleCode(faceStyleId);

            Map<String, String> urls = uploadPartImages(
                    personality,
                    styleCode,
                    emotion,
                    metadataPath,
                    metadata,
                    entries);

            upsertFace(
                    faceStyleId,
                    emotion,
                    urls.get("leftEye"),
                    urls.get("rightEye"),
                    urls.get("nose"),
                    urls.get("mouth"),
                    metadataJson);

            return ImportedFaceAsset.builder()
                    .personality(personality)
                    .styleCode(styleCode)
                    .emotion(emotion.name())
                    .leftEyeUrl(urls.get("leftEye"))
                    .rightEyeUrl(urls.get("rightEye"))
                    .noseUrl(urls.get("nose"))
                    .mouthUrl(urls.get("mouth"))
                    .build();
        } catch (IOException error) {
            throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
        }
    }

    private Map<String, byte[]> readZipEntries(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
        }

        Map<String, byte[]> entries = new HashMap<>();
        try (ZipInputStream zipInputStream = new ZipInputStream(file.getInputStream())) {
            ZipEntry entry;
            while ((entry = zipInputStream.getNextEntry()) != null) {
                if (entry.isDirectory()) {
                    continue;
                }
                entries.put(normalizeZipPath(entry.getName()), zipInputStream.readAllBytes());
            }
            return entries;
        } catch (IOException error) {
            throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
        }
    }

    private Map<String, String> uploadPartImages(
            String personality,
            String styleCode,
            Emotion emotion,
            String metadataPath,
            JsonNode metadata,
            Map<String, byte[]> entries) {
        Map<String, String> urls = new HashMap<>();
        String metadataDir = directoryName(metadataPath);

        PART_COLUMNS.keySet().forEach(partName -> {
            JsonNode part = metadata.get(partName);
            if (part == null || !part.hasNonNull("file")) {
                throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
            }

            String partFileName = part.get("file").asText();
            byte[] imageBytes = findEntryBytes(entries, metadataDir, partFileName);
            String objectKey = "%s/%s/%s/%s/%s".formatted(
                    S3_KEY_PREFIX,
                    personality,
                    styleCode,
                    emotion.name().toLowerCase(Locale.ROOT),
                    partFileName);
            uploadPng(objectKey, imageBytes);
            urls.put(partName, amazonS3.getUrl(bucket, objectKey).toString());
        });

        return urls;
    }

    private void upsertFace(
            Long faceStyleId,
            Emotion emotion,
            String leftEyeUrl,
            String rightEyeUrl,
            String noseUrl,
            String mouthUrl,
            String partMetadata) {
        int updated = jdbcTemplate.update(
                """
                        UPDATE faces
                        SET left_eye_url = ?,
                            right_eye_url = ?,
                            nose_url = ?,
                            mouth_url = ?,
                            part_metadata = CAST(? AS JSON)
                        WHERE face_style_id = ? AND emotion = ?
                        """,
                leftEyeUrl,
                rightEyeUrl,
                noseUrl,
                mouthUrl,
                partMetadata,
                faceStyleId,
                emotion.name());

        if (updated > 0) {
            return;
        }

        jdbcTemplate.update(
                """
                        INSERT INTO faces (
                            face_style_id,
                            emotion,
                            left_eye_url,
                            right_eye_url,
                            nose_url,
                            mouth_url,
                            part_metadata
                        ) VALUES (?, ?, ?, ?, ?, ?, CAST(? AS JSON))
                        """,
                faceStyleId,
                emotion.name(),
                leftEyeUrl,
                rightEyeUrl,
                noseUrl,
                mouthUrl,
                partMetadata);
    }

    private Long resolveFaceStyleId(String personality) {
        Long personalityId = jdbcTemplate.query(
                "SELECT personality_id FROM personalities WHERE personality_name = ?",
                resultSet -> resultSet.next() ? resultSet.getLong("personality_id") : null,
                personality);

        if (personalityId == null) {
            throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
        }

        Long faceStyleId = jdbcTemplate.query(
                """
                        SELECT face_style_id
                        FROM face_styles
                        WHERE personality_id = ?
                        ORDER BY face_style_id
                        LIMIT 1
                        """,
                resultSet -> resultSet.next() ? resultSet.getLong("face_style_id") : null,
                personalityId);

        if (faceStyleId != null) {
            return faceStyleId;
        }

        String styleCode = "%s_default".formatted(personality);
        jdbcTemplate.update(
                "INSERT INTO face_styles (personality_id, style_code) VALUES (?, ?)",
                personalityId,
                styleCode);

        return jdbcTemplate.query(
                "SELECT face_style_id FROM face_styles WHERE style_code = ?",
                resultSet -> resultSet.next() ? resultSet.getLong("face_style_id") : null,
                styleCode);
    }

    private String resolveStyleCode(Long faceStyleId) {
        return jdbcTemplate.query(
                "SELECT style_code FROM face_styles WHERE face_style_id = ?",
                resultSet -> resultSet.next() ? resultSet.getString("style_code") : "",
                faceStyleId);
    }

    private void uploadPng(String objectKey, byte[] imageBytes) {
        ObjectMetadata objectMetadata = new ObjectMetadata();
        objectMetadata.setContentLength(imageBytes.length);
        objectMetadata.setContentType("image/png");

        amazonS3.putObject(new PutObjectRequest(
                bucket,
                objectKey,
                new ByteArrayInputStream(imageBytes),
                objectMetadata));
    }

    private byte[] findEntryBytes(Map<String, byte[]> entries, String metadataDir, String fileName) {
        String sameDirPath = metadataDir.isBlank() ? fileName : metadataDir + "/" + fileName;
        byte[] bytes = entries.get(sameDirPath);
        if (bytes != null) {
            return bytes;
        }

        return entries.entrySet().stream()
                .filter(entry -> fileName(entry.getKey()).equals(fileName))
                .findFirst()
                .map(Map.Entry::getValue)
                .orElseThrow(() -> new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE));
    }

    private String resolvePersonality(String fileStem) {
        for (String suffix : List.of("Happy", "Angry", "Cry", "Boring", "Laughing")) {
            if (fileStem.endsWith(suffix)) {
                return fileStem.substring(0, fileStem.length() - suffix.length());
            }
        }
        throw new BbaekkomException(ErrorCode.INVALID_INPUT_VALUE);
    }

    private Emotion resolveEmotion(String fileStem, String personality) {
        String emotionName = fileStem.substring(personality.length()).toUpperCase(Locale.ROOT);
        return Emotion.valueOf(emotionName);
    }

    private String normalizeZipPath(String path) {
        return path.replace("\\", "/").replaceFirst("^/+", "");
    }

    private String directoryName(String path) {
        int index = path.lastIndexOf('/');
        return index < 0 ? "" : path.substring(0, index);
    }

    private String fileName(String path) {
        int index = path.lastIndexOf('/');
        return index < 0 ? path : path.substring(index + 1);
    }

    private String fileStem(String fileName) {
        if (fileName.endsWith(".face.json")) {
            return fileName.substring(0, fileName.length() - ".face.json".length());
        }
        int index = fileName.lastIndexOf('.');
        return index < 0 ? fileName : fileName.substring(0, index);
    }

    @Getter
    @Builder
    public static class FaceAssetImportResponse {
        private final int importedCount;
        private final List<ImportedFaceAsset> faces;
    }

    @Getter
    @Builder
    public static class ImportedFaceAsset {
        private final String personality;
        private final String styleCode;
        private final String emotion;
        private final String leftEyeUrl;
        private final String rightEyeUrl;
        private final String noseUrl;
        private final String mouthUrl;
    }
}
