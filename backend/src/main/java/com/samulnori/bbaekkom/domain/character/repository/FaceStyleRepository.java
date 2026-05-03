package com.samulnori.bbaekkom.domain.character.repository;

import com.samulnori.bbaekkom.domain.character.entity.FaceStyle;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FaceStyleRepository extends JpaRepository<FaceStyle, Long> {

    @EntityGraph(attributePaths = "personality")
    Optional<FaceStyle> findFirstByPersonalityIdOrderByIdAsc(Long personalityId);
}
