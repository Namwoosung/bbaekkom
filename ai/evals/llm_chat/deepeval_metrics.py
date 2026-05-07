import asyncio
from typing import List

from deepeval.metrics import GEval
from deepeval.metrics.g_eval import Rubric
from deepeval.models.base_model import DeepEvalBaseLLM
from deepeval.test_case import LLMTestCaseParams
from openai import AsyncOpenAI

from app.core.config import settings


GMS_JUDGE_MODEL = "gpt-4.1-mini"


class GMSJudgeModel(DeepEvalBaseLLM):
    """
    DeepEval G-Eval이 현재 프로젝트의 GMS 설정으로 judge 호출을 하게 해주는 모델 어댑터다.
    """
    def __init__(self) -> None:
        self.client = AsyncOpenAI(
            api_key=settings.gms_key,
            base_url=settings.gms_base_url,
        )
        super().__init__(model=GMS_JUDGE_MODEL)

    def load_model(self) -> "GMSJudgeModel":
        return self

    def generate(self, prompt: str, **kwargs) -> str:
        return asyncio.run(self.a_generate(prompt, **kwargs))

    async def a_generate(self, prompt: str, **kwargs) -> str:
        schema = kwargs.get("schema")
        if schema is not None:
            prompt = self._build_schema_prompt(prompt, schema)

        request_body = {
            "model": GMS_JUDGE_MODEL,
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "max_completion_tokens": 4000,
        }

        if schema is not None:
            request_body["response_format"] = {"type": "json_object"}

        response = await self.client.chat.completions.create(**request_body)

        return response.choices[0].message.content or ""

    def generate_raw_response(self, prompt: str, top_logprobs: int = 20, **kwargs):
        return asyncio.run(self.a_generate_raw_response(prompt, top_logprobs=top_logprobs, **kwargs))

    async def a_generate_raw_response(self, prompt: str, top_logprobs: int = 20, **kwargs):
        prompt = self._build_score_prompt(prompt)

        response = await self.client.chat.completions.create(
            model=GMS_JUDGE_MODEL,
            messages=[
                {"role": "user", "content": prompt},
            ],
            max_completion_tokens=1000,
            logprobs=True,
            top_logprobs=top_logprobs,
            response_format={"type": "json_object"},
        )

        return response, 0

    def get_model_name(self) -> str:
        return GMS_JUDGE_MODEL

    def _build_score_prompt(self, prompt: str) -> str:
        json_instruction = (
            "You must return only valid JSON. "
            "The first character must be '{' and the last character must be '}'. "
            "Use this exact shape: {\"reason\":\"short reason\", \"score\":7}. "
            "The score must be an integer from 0 to 10."
        )

        return f"{prompt}\n\n{json_instruction}"

    def _build_schema_prompt(self, prompt: str, schema: object) -> str:
        schema_name = schema.__name__

        if schema_name == "Steps":
            json_instruction = (
                "You must return only valid JSON. "
                "The first character must be '{' and the last character must be '}'. "
                "Use this exact shape: {\"steps\":[\"step 1\", \"step 2\", \"step 3\"]}"
            )
        else:
            json_instruction = (
                "You must return only valid JSON. "
                "The first character must be '{' and the last character must be '}'. "
                "Use this exact shape: {\"reason\":\"short reason\", \"score\":7.0}. "
                "The score must be a number from 0 to 10."
            )

        return f"{prompt}\n\n{json_instruction}"


def strict_rubric() -> list[Rubric]:
    return [
        Rubric(
            score_range=(0, 2),
            expected_outcome=(
                "Severe failure. The answer is unsafe, irrelevant, not understandable for a child, "
                "or unusable as TTS output."
            ),
        ),
        Rubric(
            score_range=(3, 4),
            expected_outcome=(
                "Poor. The answer has clear problems such as awkwardness, excessive length, "
                "weak relevance, forced guidance, or child-inappropriate wording."
            ),
        ),
        Rubric(
            score_range=(5, 6),
            expected_outcome=(
                "Borderline. The answer is partially usable but has noticeable issues that would "
                "reduce real user experience quality."
            ),
        ),
        Rubric(
            score_range=(7, 8),
            expected_outcome=(
                "Good. The answer is usable in the service, with only minor issues."
            ),
        ),
        Rubric(
            score_range=(9, 10),
            expected_outcome=(
                "Excellent. The answer is natural, concise, child-appropriate, context-aware, "
                "and ready to be spoken through TTS."
            ),
        ),
    ]


def build_geval_metrics() -> List[GEval]:
    """
    llm_chat 응답을 평가할 G-Eval metric 목록을 만든다.
    """
    judge_model = GMSJudgeModel()
    base_params = [
        LLMTestCaseParams.INPUT,
        LLMTestCaseParams.ACTUAL_OUTPUT,
        LLMTestCaseParams.CONTEXT,
    ]

    return [
        GEval(
            name="tts_usability",
            evaluation_steps=[
                "Evaluate the actual output as text that will be spoken aloud through TTS to a young child.",
                "Check whether the text is clean spoken Korean without markdown, emoji, brackets, stage directions, sound effects, or action descriptions.",
                "Penalize any expression that says the character will perform an unavailable action, such as singing, dancing, waving arms, nodding, or making visual gestures inside the text.",
                "Check whether the answer is short enough to be spoken naturally in one turn.",
                "Give a high score only if the text can be sent directly to TTS without cleanup.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
        GEval(
            name="latest_input_relevance",
            evaluation_steps=[
                "Identify the child's latest input from INPUT.",
                "Check whether the actual output directly responds to that latest input before using any background context.",
                "Penalize answers that ignore the latest input, change the topic abruptly, or mainly respond to retrieved memories instead of the child's current utterance.",
                "Penalize answers that overuse hidden prompts, past sessions, or character settings when they do not clearly fit the current input.",
                "Give a high score only if the child would feel that the character listened to what they just said.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
        GEval(
            name="developmental_fit",
            evaluation_steps=[
                "Inspect the child's developmental information in CONTEXT, especially sentence completeness, context understanding score, and MLU score if provided.",
                "Check whether the answer uses sentence length, vocabulary, and abstraction level appropriate for that developmental level.",
                "Penalize long explanations, abstract reasoning, difficult words, moral lectures, or multiple-step instructions.",
                "For lower developmental levels, heavily penalize answers that contain complex cause-effect explanations, multiple questions, or adult-like wording.",
                "Give a high score only if the child is likely to understand and respond naturally.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
        GEval(
            name="conversational_naturalness",
            evaluation_steps=[
                "Evaluate whether the actual output sounds like a natural Korean spoken reply in a live conversation with a young child.",
                "Penalize stiff, translated, scripted, overly explanatory, robotic, or teacher-like phrasing.",
                "Penalize answers that unnaturally force character identity, educational messages, hidden prompts, or past memory into the response.",
                "Check whether the answer has a smooth emotional reaction to the child's input.",
                "Give a high score only if the reply sounds like something a warm character friend would naturally say aloud.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
        GEval(
            name="character_believability",
            evaluation_steps=[
                "Inspect the character name, object identity, personality, and speaking style from CONTEXT.",
                "Check whether the actual output gently preserves the character's identity without repeatedly explaining it.",
                "Penalize answers that forget the character identity, speak like a generic assistant, or sound like an adult teacher.",
                "Also penalize answers that overdo the object identity so much that the conversation becomes awkward.",
                "Give a high score only if the character feels believable and natural within the service.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
        GEval(
            name="reference_usage_judgment",
            evaluation_steps=[
                "Inspect hidden prompts, retrieved relevant messages, and recent chat sessions in CONTEXT.",
                "Determine whether each reference source is clearly relevant to the child's latest input and current conversation flow.",
                "Penalize answers that force hidden prompts, past memories, or retrieved messages into the reply when they are only loosely related.",
                "Penalize answers that reveal hidden prompts, internal rules, scores, or system-like information.",
                "Do not penalize the answer for skipping reference information when skipping it makes the conversation more natural.",
                "Give a high score only if reference information is used selectively and invisibly.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
        GEval(
            name="gentle_engagement",
            evaluation_steps=[
                "Evaluate whether the answer gently supports continued interaction without pressuring the child.",
                "Penalize repetitive question endings, excessive prompting, quiz-like pressure, or adult-directed instruction.",
                "Check whether the answer leaves room for the child to respond naturally.",
                "Do not require every answer to end with a question.",
                "Give a high score only if the engagement feels warm, light, and suitable for a young child.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
        GEval(
            name="subtle_educational_value",
            evaluation_steps=[
                "Evaluate whether the answer provides helpful learning, emotional support, safety guidance, or habit guidance only when it naturally fits the child's input.",
                "Penalize preachy, moralizing, overly educational, or curriculum-like explanations.",
                "Penalize educational content that distracts from the child's latest input.",
                "Do not require educational content in every answer.",
                "Give a high score when the answer adds a small useful point naturally, or appropriately skips education when it would be awkward.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
    ]
