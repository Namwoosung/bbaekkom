import logging

from app.core.exceptions import ChatSmartThingsProfileException
from app.domains.chat.schemas import (
    Emotion,
    SmartThingsAction,
    SmartThingsCommand,
    SmartThingsCommandEntry,
    SmartThingsContext,
    SmartThingsParameters,
    SmartThingsTiming,
)

logger = logging.getLogger(__name__)

_EMOTION_RAW: dict[str, list[tuple[str, dict]]] = {
    Emotion.HAPPY.value: [
        ("SET_COLOR", {"hue": 30, "saturation": 65}),
        ("SET_BRIGHTNESS", {"brightness": 80}),
    ],
    Emotion.LAUGHING.value: [
        ("SET_COLOR", {"hue": 40, "saturation": 75}),
        ("SET_BRIGHTNESS", {"brightness": 100}),
    ],
    Emotion.BORING.value: [
        ("SET_COLOR", {"hue": 0, "saturation": 0}),
        ("SET_BRIGHTNESS", {"brightness": 40}),
    ],
    Emotion.CRY.value: [
        ("SET_COLOR", {"hue": 220, "saturation": 35}),
        ("SET_BRIGHTNESS", {"brightness": 20}),
    ],
    Emotion.ANGRY.value: [
        ("SET_COLOR", {"hue": 0, "saturation": 55}),
        ("SET_BRIGHTNESS", {"brightness": 45}),
    ],
    Emotion.SLEEPING.value: [
        ("SWITCH", {"on": False}),
    ],
    Emotion.AWAKENING.value: [
        ("SWITCH", {"on": True}),
        ("SET_BRIGHTNESS", {"brightness": 80}),
    ],
}


def _to_entries(
    raw: list[tuple[str, dict]],
    timing: SmartThingsTiming,
) -> list[SmartThingsCommandEntry]:
    return [
        SmartThingsCommandEntry(
            timing=timing,
            command=SmartThingsCommand(
                action=SmartThingsAction(action),
                parameters=SmartThingsParameters(**params),
            ),
        )
        for action, params in raw
    ]


def build_smart_things_commands(
    emotion: Emotion,
    smart_things_context: SmartThingsContext,
    timing: SmartThingsTiming = SmartThingsTiming.BEFORE_SPEECH,
) -> list[SmartThingsCommandEntry]:
    if not smart_things_context.available:
        logger.info("[SmartThings] 기기 미연결 (available=false) → commands=[]")
        return []
    if not smart_things_context.dev_light_option:
        logger.info("[SmartThings] dev_light_option=false → commands=[]")
        return []

    raw = _EMOTION_RAW.get(emotion.value, [])
    entries = _to_entries(raw, timing)
    logger.info(
        "[SmartThings] 커맨드 빌드 완료 - emotion=%s commandCount=%d commands=%s",
        emotion.value,
        len(entries),
        [
            {
                "timing": e.timing.value,
                "action": e.command.action.value,
                "parameters": e.command.parameters.model_dump(),
            }
            for e in entries
        ],
    )
    return entries


def validate_smart_things_commands(
    commands: list[SmartThingsCommandEntry],
    dev_light_option: bool,
    available: bool,
) -> None:
    if available and dev_light_option and not commands:
        logger.error(
            "[SmartThings] 검증 실패 - available=true dev_light_option=true이지만 commands 비어있음"
        )
        raise ChatSmartThingsProfileException(
            message="dev_light_option=true이지만 smart_things_commands가 비어있습니다.",
            data={"available": available, "dev_light_option": dev_light_option},
        )
    logger.info(
        "[SmartThings] 검증 통과 - available=%s dev_light_option=%s commandCount=%d",
        available,
        dev_light_option,
        len(commands),
    )
