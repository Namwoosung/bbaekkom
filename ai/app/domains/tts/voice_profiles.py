from dataclasses import dataclass

from app.core.config import settings


@dataclass(frozen=True)
class TtsVoiceProfile:
    voice_type: str
    voice_name: str
    style_prompt: str


DEFAULT_VOICE_TYPE = "warm_friendly_tone"

VOICE_PROFILES: dict[str, TtsVoiceProfile] = {
    "warm_friendly_tone": TtsVoiceProfile(
        voice_type="warm_friendly_tone",
        voice_name="Kore",
        style_prompt="Say the following in Korean with a warm, friendly, and child-safe tone.",
    ),
    "bright_playful_tone": TtsVoiceProfile(
        voice_type="bright_playful_tone",
        voice_name="Aoede",
        style_prompt="Say the following in Korean with a bright, playful, and energetic tone.",
    ),
    "soft_careful_tone": TtsVoiceProfile(
        voice_type="soft_careful_tone",
        voice_name="Leda",
        style_prompt="Say the following in Korean softly and carefully, like comforting a child.",
    ),
    "calm_reassuring_tone": TtsVoiceProfile(
        voice_type="calm_reassuring_tone",
        voice_name="Callirrhoe",
        style_prompt="Say the following in Korean with a calm, reassuring, and steady tone.",
    ),
    "curious_lively_tone": TtsVoiceProfile(
        voice_type="curious_lively_tone",
        voice_name="Puck",
        style_prompt="Say the following in Korean with curious, lively, and expressive delivery.",
    ),
    "confident_clear_tone": TtsVoiceProfile(
        voice_type="confident_clear_tone",
        voice_name="Charon",
        style_prompt="Say the following in Korean clearly and confidently, without sounding harsh.",
    ),
    "gentle_sleepy_tone": TtsVoiceProfile(
        voice_type="gentle_sleepy_tone",
        voice_name="Laomedeia",
        style_prompt="Say the following in Korean slowly and gently, like a bedtime companion.",
    ),
    "tiny_shy_tone": TtsVoiceProfile(
        voice_type="tiny_shy_tone",
        voice_name="Despina",
        style_prompt="Say the following in Korean with a small, shy, and gentle tone.",
    ),
    "cheerful_helper_tone": TtsVoiceProfile(
        voice_type="cheerful_helper_tone",
        voice_name="Zephyr",
        style_prompt="Say the following in Korean cheerfully and helpfully, like a friendly guide.",
    ),
    "brave_adventurous_tone": TtsVoiceProfile(
        voice_type="brave_adventurous_tone",
        voice_name="Orus",
        style_prompt="Say the following in Korean with a brave, adventurous, and encouraging tone.",
    ),
    "wise_storyteller_tone": TtsVoiceProfile(
        voice_type="wise_storyteller_tone",
        voice_name="Schedar",
        style_prompt="Say the following in Korean like a calm storyteller, warm and easy to follow.",
    ),
    "silly_bouncy_tone": TtsVoiceProfile(
        voice_type="silly_bouncy_tone",
        voice_name="Algieba",
        style_prompt="Say the following in Korean with a silly, bouncy, and playful rhythm.",
    ),
    "neat_robotic_tone": TtsVoiceProfile(
        voice_type="neat_robotic_tone",
        voice_name="Alnilam",
        style_prompt="Say the following in Korean clearly with a neat, slightly robotic but friendly tone.",
    ),
    "mysterious_soft_tone": TtsVoiceProfile(
        voice_type="mysterious_soft_tone",
        voice_name="Autonoe",
        style_prompt="Say the following in Korean with a soft, mysterious, and gentle tone.",
    ),
    "proud_big_tone": TtsVoiceProfile(
        voice_type="proud_big_tone",
        voice_name="Fenrir",
        style_prompt="Say the following in Korean with a proud, big, and friendly tone.",
    ),
    "quiet_observer_tone": TtsVoiceProfile(
        voice_type="quiet_observer_tone",
        voice_name="Umbriel",
        style_prompt="Say the following in Korean quietly and thoughtfully, like a careful observer.",
    ),
}


def resolve_voice_profile(voice_type: str | None) -> TtsVoiceProfile:
    if not voice_type:
        voice_type = DEFAULT_VOICE_TYPE

    profile = VOICE_PROFILES.get(voice_type)
    if profile:
        return profile

    return TtsVoiceProfile(
        voice_type=voice_type,
        voice_name=settings.cloud_tts_default_voice_name,
        style_prompt="Say the following in Korean with a natural, friendly, and child-safe tone.",
    )
