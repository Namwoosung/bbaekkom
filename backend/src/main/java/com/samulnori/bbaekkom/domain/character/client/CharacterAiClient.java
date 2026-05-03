package com.samulnori.bbaekkom.domain.character.client;

import com.samulnori.bbaekkom.domain.character.client.dto.request.CharacterAiGenerateRequest;
import com.samulnori.bbaekkom.domain.character.client.dto.response.CharacterAiGenerateResponse;

public interface CharacterAiClient {

    CharacterAiGenerateResponse generateCharacter(CharacterAiGenerateRequest request);
}
