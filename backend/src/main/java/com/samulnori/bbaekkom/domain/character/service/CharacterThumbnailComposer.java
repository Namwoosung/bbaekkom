package com.samulnori.bbaekkom.domain.character.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.samulnori.bbaekkom.common.exception.BbaekkomException;
import com.samulnori.bbaekkom.common.exception.ErrorCode;
import com.samulnori.bbaekkom.domain.character.client.dto.response.CharacterAiFacePositionPartResponse;
import com.samulnori.bbaekkom.domain.character.client.dto.response.CharacterAiFacePositionResponse;
import com.samulnori.bbaekkom.domain.character.entity.Face;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Map;
import javax.imageio.ImageIO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CharacterThumbnailComposer {

    private static final String LEFT_EYE = "leftEye";
    private static final String RIGHT_EYE = "rightEye";
    private static final String NOSE = "nose";
    private static final String MOUTH = "mouth";

    private final CharacterImageStorage characterImageStorage;

    public byte[] compose(
            byte[] baseImageBytes,
            CharacterAiFacePositionResponse facePosition,
            Face face,
            JsonNode partMetadata) {
        try {
            BufferedImage baseImage = readImage(baseImageBytes);
            BufferedImage canvas = new BufferedImage(
                    baseImage.getWidth(),
                    baseImage.getHeight(),
                    BufferedImage.TYPE_INT_ARGB);

            Graphics2D graphics = canvas.createGraphics();
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.drawImage(baseImage, 0, 0, null);

            drawPart(graphics, canvas, facePosition, partMetadata, LEFT_EYE, face.getLeftEyeUrl());
            drawPart(graphics, canvas, facePosition, partMetadata, RIGHT_EYE, face.getRightEyeUrl());
            drawPart(graphics, canvas, facePosition, partMetadata, NOSE, face.getNoseUrl());
            drawPart(graphics, canvas, facePosition, partMetadata, MOUTH, face.getMouthUrl());

            graphics.dispose();
            return writePng(canvas);
        } catch (IOException | RuntimeException e) {
            if (e instanceof BbaekkomException bbaekkomException) {
                throw bbaekkomException;
            }
            throw new BbaekkomException(ErrorCode.CHARACTER_THUMBNAIL_GENERATION_FAILED);
        }
    }

    private void drawPart(
            Graphics2D graphics,
            BufferedImage canvas,
            CharacterAiFacePositionResponse facePosition,
            JsonNode partMetadata,
            String partName,
            String partImageUrl) throws IOException {
        Map<String, CharacterAiFacePositionPartResponse> parts = facePosition.getParts();
        if (parts == null || !parts.containsKey(partName)) {
            throw new BbaekkomException(ErrorCode.AI_SERVER_RESPONSE_ERROR);
        }

        CharacterAiFacePositionPartResponse target = parts.get(partName);
        BufferedImage partImage = readImage(characterImageStorage.downloadImageByUrl(partImageUrl));

        int targetWidth = Math.max(1, (int) Math.round(target.getWidth() * canvas.getWidth()));
        int targetHeight = Math.max(1, (int) Math.round(target.getHeight() * canvas.getHeight()));
        double targetCenterX = target.getCenterX() * canvas.getWidth();
        double targetCenterY = target.getCenterY() * canvas.getHeight();
        double anchorX = resolveAnchor(partMetadata, partName, "x");
        double anchorY = resolveAnchor(partMetadata, partName, "y");
        double rotation = target.getRotation() == null ? 0 : target.getRotation();

        double drawX = targetCenterX - targetWidth * anchorX;
        double drawY = targetCenterY - targetHeight * anchorY;
        double pivotX = drawX + targetWidth * anchorX;
        double pivotY = drawY + targetHeight * anchorY;

        AffineTransform transform = new AffineTransform();
        transform.translate(drawX, drawY);
        transform.rotate(Math.toRadians(rotation), pivotX - drawX, pivotY - drawY);
        transform.scale((double) targetWidth / partImage.getWidth(), (double) targetHeight / partImage.getHeight());
        graphics.drawImage(partImage, transform, null);
    }

    private double resolveAnchor(JsonNode partMetadata, String partName, String axis) {
        JsonNode anchor = partMetadata.path(partName).path("anchor").path(axis);
        if (!anchor.isNumber()) {
            return 0.5;
        }
        return anchor.asDouble();
    }

    private BufferedImage readImage(byte[] imageBytes) throws IOException {
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(imageBytes));
        if (image == null) {
            throw new BbaekkomException(ErrorCode.CHARACTER_THUMBNAIL_GENERATION_FAILED);
        }
        return image;
    }

    private byte[] writePng(BufferedImage image) throws IOException {
        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        ImageIO.write(image, "png", outputStream);
        return outputStream.toByteArray();
    }
}
