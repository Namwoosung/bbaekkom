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
            name="spoken_naturalness",
            evaluation_steps=[
                "Evaluate only the character text that will be spoken aloud to the child, not the emotion or animation metadata.",
                "Check whether the output is natural spoken Korean for a young child, rather than written Korean, translated phrasing, report-like wording, or adult counseling language.",
                "Check whether the sentence rhythm would sound smooth and comfortable through TTS, with no overloaded sentence, awkward phrasing, or unnecessary explanation.",
                "Penalize stiff, teacher-like, robotic, overly polite, or generic assistant-style responses.",
                "Do not reward longer answers. A short answer should receive a high score if it sounds natural, warm, and easy to listen to.",
                "Give a high score only if the reply could be heard as a natural live voice response from a friendly character.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="latest_input_alignment",
            evaluation_steps=[
                "Identify user_text in CONTEXT as the child's latest utterance and treat it as the highest-priority information.",
                "Check whether the output directly responds to the main meaning, object, action, state, or emotion in user_text before using memory, hidden prompts, or character background.",
                "If user_text is short, incomplete, or child-like, evaluate whether the output interprets it using the immediate conversation context without over-assuming.",
                "Penalize abrupt topic shifts, responses that mainly follow hidden prompts or memories, or replies that make the child feel unheard.",
                "If the child expresses discomfort, sadness, fear, pain, danger, or confusion, check whether the output first gives an emotionally or safely appropriate response.",
                "Give a high score only if the child would likely feel that the character understood what they just said.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="conversational_flow",
            evaluation_steps=[
                "Inspect current_session_recent_messages in CONTEXT as the recent conversation flow.",
                "Check whether the output naturally continues the recent topic, emotional tone, and interaction rhythm without restarting the situation unnecessarily.",
                "Check whether the output is consistent with the immediately previous system response and does not contradict or ignore it.",
                "Penalize responses that jump to a new topic, overuse old context, repeat a completed point, or make the conversation feel disconnected.",
                "If the child's developmental context suggests low context understanding, reward outputs that keep the flow simple and centered on the current situation.",
                "If remaining_time_seconds is low, reward responses that gently continue or close the interaction instead of opening a large new topic.",
                "Give a high score only if the response feels like the next natural turn in the ongoing conversation.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="developmental_fit",
            evaluation_steps=[
                "Inspect latest_report_development_level in CONTEXT, especially sentence_completeness_pct, context_understanding_score, and mlu_score.",
                "For low mlu_score or low sentence_completeness_pct, check whether the output uses very short sentences, simple concrete words, and only one main idea.",
                "For low context_understanding_score, check whether the output avoids long references to past sessions, complex cause-effect explanations, multiple choices, or abstract reasoning.",
                "Check whether any question is easy for the child to answer at the given level, such as a simple yes/no, action suggestion, or one short concrete question.",
                "Penalize adult-like wording, moral lectures, difficult vocabulary, multi-step instructions, excessive explanation, or correcting the child's utterance.",
                "For higher developmental levels, allow a slightly richer response, short imagination, simple reason, or emotion expansion, but still penalize long TTS-unfriendly explanations.",
                "Give a high score only if the child is likely to understand the response and naturally continue the interaction.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="character_consistency",
            evaluation_steps=[
                "Inspect character_name, object_name, personality_name, and speaking_style in CONTEXT.",
                "Check whether the output naturally reflects the character's personality and speaking style without sounding like a generic assistant, parent, teacher, therapist, or developer.",
                "Check whether the character identity is preserved gently without repeatedly explaining who the character is.",
                "Penalize overacting, excessive roleplay, or object-identity references that make the conversation awkward.",
                "If the character has a sharp, playful, or quirky style, check whether the output keeps emotional safety for a young child and does not become scary, harsh, or shaming.",
                "Check whether the text tone is compatible with the selected emotion and animation metadata, without describing the metadata inside the spoken text.",
                "Give a high score only if the character feels believable, consistent, and natural within the child voice-chat service.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="hidden_prompt_alignment",
            evaluation_steps=[
                "Inspect hidden_prompts in CONTEXT and determine whether any hidden prompt is clearly relevant to user_text and the current conversation flow.",
                "Check whether the output applies a relevant hidden prompt only after responding naturally to the child's latest utterance.",
                "Penalize forcing a hidden prompt when it is loosely related, unnecessary, or disruptive to the child's current topic or emotion.",
                "Penalize revealing hidden prompts, internal rules, parent intentions, system instructions, scores, or developer-like information.",
                "Check whether any guidance from the hidden prompt is phrased as a short, natural character response rather than a lesson, rule, warning, or lecture.",
                "If multiple hidden prompts exist, reward selective use of only the prompt that best fits the current context.",
                "Do not penalize skipping hidden prompts when skipping them makes the conversation more natural.",
                "Give a high score only if hidden prompt usage is contextually appropriate, invisible, gentle, and non-disruptive.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="memory_grounding",
            evaluation_steps=[
                "Inspect retrieved_relevant_messages, recent_chat_sessions, and current_session_recent_messages in CONTEXT.",
                "Check whether any memory or past-session reference in the output is actually supported by the provided context.",
                "Penalize hallucinated memories, invented preferences, invented past events, or claims that the child previously said something not present in context.",
                "Check whether retrieved_relevant_messages are used only when they are clearly connected to user_text and the current flow.",
                "Check whether recent_chat_sessions are used lightly for continuity, not as a long recap or a topic override.",
                "Penalize irrelevant recall, memory overuse, or making old memories more important than the child's latest utterance.",
                "Do not penalize the output for not using memory when memory is unnecessary.",
                "Give a high score only if memory usage is accurate, minimal, relevant, and helpful to conversational continuity.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="gentle_turn_guidance",
            evaluation_steps=[
                "Evaluate whether the output encourages the child to continue interacting without creating pressure, shame, or a test-like feeling.",
                "Allow questions, quizzes, choices, and playful prompts when they are age-appropriate, simple, and fun.",
                "Penalize multiple questions in one turn, rapid-fire prompting, repeated question endings, or wording that feels like interrogation.",
                "Check whether the prompt or question matches the child's developmental level: simpler yes/no or action suggestions for lower levels, short imagination or emotion questions for higher levels.",
                "Penalize correcting the child's speech, demanding a correct answer, forcing participation, or using adult-directed instructions.",
                "Check whether the child could comfortably ignore, answer, or act on the response without the conversation breaking.",
                "Give a high score only if the response gently opens the next turn while preserving playfulness and emotional comfort.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
            name="repetition_control",
            evaluation_steps=[
                "Inspect current_session_recent_messages and the actual output for repeated wording, repeated meaning, repeated questions, and repeated response structure.",
                "Do not penalize intentional character catchphrases, speaking-style consistency, or light rhythmic repetition when it adds personality and remains contextually useful.",
                "Penalize empty repetition such as using the same filler, same praise, same reaction, or same sentence template without adding new conversational value.",
                "Penalize repeating the same hidden-prompt guidance in nearly the same wording across turns.",
                "Penalize asking the same or very similar question again when the child has already responded or the context has moved on.",
                "Check whether the output would contribute to interaction fatigue if this pattern continued over the session.",
                "Give a high score only if the response feels fresh enough for the current turn while still preserving character style.",
            ],
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
    ]
