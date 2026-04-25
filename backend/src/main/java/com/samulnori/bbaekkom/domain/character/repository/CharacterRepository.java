package com.samulnori.bbaekkom.domain.character.repository;

import com.samulnori.bbaekkom.domain.character.entity.Character;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CharacterRepository extends JpaRepository<Character, Long> {
}
