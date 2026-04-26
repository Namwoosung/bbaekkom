package com.samulnori.bbaekkom.domain.character.service;

import com.samulnori.bbaekkom.domain.character.dto.response.CharacterListResponse;
import com.samulnori.bbaekkom.domain.character.entity.Character;
import com.samulnori.bbaekkom.domain.character.repository.CharacterRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CharacterListService {

    private final CharacterRepository characterRepository;

    public CharacterListResponse getCharacterList(Long profileId, Pageable pageable) {
        Page<Character> characterPage = characterRepository.findAllByProfileId(profileId, pageable);
        return CharacterListResponse.of(characterPage);
    }
}
