package com.samulnori.bbaekkom.domain.character.repository;

import com.samulnori.bbaekkom.common.enums.Emotion;
import com.samulnori.bbaekkom.domain.character.entity.Face;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FaceRepository extends JpaRepository<Face, Long> {

    Optional<Face> findByFaceStyleIdAndEmotion(Long faceStyleId, Emotion emotion);

    List<Face> findAllByFaceStyleId(Long faceStyleId);
}
