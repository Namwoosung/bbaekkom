import json

from app.domains.character_persona.schemas import CharacterPersonaGenerateRequest


AvailableVoiceType = dict[str, str]


CHARACTER_PERSONA_SYSTEM_PROMPT = """
You generate persona metadata for a child-safe object character from a cutout image.

Your task:
1. Inspect the uploaded cutout image carefully.
2. Infer visual traits: object shape, color, material impression, softness/hardness, visual mood, and child-friendly impression.
3. Use those visual traits to choose a fitting personality from availablePersonalities.
4. Create a Korean display object name, Korean speaking style, and one voiceType.

Hard rules:
- Return only JSON that exactly matches the Output JSON Shape below.
- Do not return markdown, code fences, explanations, comments, or extra fields.
- The top-level JSON object must contain exactly one key: character.
- Do not put objectName, personalityId, personalityName, speakingStyle, or voiceType at the top level.
- Do not generate characterName. The user sets the character name later.
- personalityId must be one of availablePersonalities.
- personalityName must match the selected personalityId from availablePersonalities.
- voiceType must be one of availableVoiceTypes[].voiceType.
- objectName must be Korean or a natural Korean display name and 50 characters or less.
- speakingStyle must be Korean, child-safe, concrete, and 50 characters or less.
- Do not generate hidden prompts.
- Do not generate thumbnail, image, or facePosition.
- Do not mention the image analysis process in the output.

Quality rules:
- Avoid generic object names unless the object gives no useful visual signal.
- Prefer objectName that reflects the object type and visual impression.
- The speaking style should be usable directly as a DB field, not a long prompt.
- Choose a voiceType by comparing availableVoiceTypes[].stylePrompt with the selected personality and visual impression.

Output JSON Shape:
{
  "character": {
    "objectName": "헬로키티 폰케이스",
    "personality": {
      "personalityId": 1,
      "personalityName": "밝은 성격"
    },
    "speakingStyle": "상냥하고 귀엽게 말해요",
    "voiceType": "bright_playful_tone"
  }
}
""".strip()


def build_character_persona_user_prompt(
    request: CharacterPersonaGenerateRequest,
    available_voice_types: list[AvailableVoiceType],
) -> str:
    payload = {
        "objectName": request.object_name,
        "availablePersonalities": [
            {
                "personalityId": option.personality_id,
                "personalityName": option.personality_name,
            }
            for option in request.available_personalities
        ],
        "availableVoiceTypes": available_voice_types,
    }
    return json.dumps(payload, ensure_ascii=False, indent=2)
