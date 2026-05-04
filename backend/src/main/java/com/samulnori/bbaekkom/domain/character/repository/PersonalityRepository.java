package com.samulnori.bbaekkom.domain.character.repository;

import com.samulnori.bbaekkom.domain.character.entity.Personality;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PersonalityRepository extends JpaRepository<Personality, Long> {

    List<Personality> findAllByOrderByIdAsc();
}
