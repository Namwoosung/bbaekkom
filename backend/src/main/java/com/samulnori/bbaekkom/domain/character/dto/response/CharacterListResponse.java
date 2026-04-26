package com.samulnori.bbaekkom.domain.character.dto.response;

import com.samulnori.bbaekkom.domain.character.entity.Character;
import lombok.Builder;
import lombok.Getter;
import org.springframework.data.domain.Page;

import java.util.List;
import java.util.stream.Collectors;

@Getter
@Builder
public class CharacterListResponse {
    private final List<CharacterSummaryResponse> characters;
    private final int pageNumber;
    private final int pageSize;
    private final long totalElements;
    private final int totalPages;
    private final boolean hasNext;

    public static CharacterListResponse of(Page<Character> characterPage) {
        List<CharacterSummaryResponse> characters = characterPage.getContent().stream()
                .map(CharacterSummaryResponse::from)
                .collect(Collectors.toList());

        return CharacterListResponse.builder()
                .characters(characters)
                .pageNumber(characterPage.getNumber())
                .pageSize(characterPage.getSize())
                .totalElements(characterPage.getTotalElements())
                .totalPages(characterPage.getTotalPages())
                .hasNext(characterPage.hasNext())
                .build();
    }
}
