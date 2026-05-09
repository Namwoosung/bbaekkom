import asyncio
import json
import threading
from typing import Any, Coroutine, Dict, List, Mapping, TypeVar

from deepeval.metrics import GEval
from deepeval.metrics.g_eval import Rubric
from deepeval.models.base_model import DeepEvalBaseLLM
from deepeval.test_case import LLMTestCaseParams
from openai import AsyncOpenAI

from app.core.config import settings


GMS_JUDGE_MODEL = "gpt-4.1-mini"

SCHEMA_MAX_COMPLETION_TOKENS = 4000
RAW_SCORE_MAX_COMPLETION_TOKENS = 3000
JUDGE_TEMPERATURE = 0.0
MAX_TOP_LOGPROBS = 20
RAW_RESPONSE_RETRY_COUNT = 3

T = TypeVar("T")


def _run_coro_sync(coro: Coroutine[Any, Any, T]) -> T:
    """
    Run an async coroutine from DeepEval's sync custom-model hooks.
    """
    try:
        asyncio.get_running_loop()
    except RuntimeError:
        return asyncio.run(coro)

    result: dict[str, T] = {}
    error: dict[str, BaseException] = {}

    def runner() -> None:
        try:
            result["value"] = asyncio.run(coro)
        except BaseException as exc:
            error["value"] = exc

    thread = threading.Thread(target=runner, daemon=True)
    thread.start()
    thread.join()

    if "value" in error:
        raise error["value"]

    return result["value"]


def _json_schema_response_format(name: str, properties: dict[str, Any], required: list[str]) -> dict[str, Any]:
    return {
        "type": "json_schema",
        "json_schema": {
            "name": name,
            "strict": True,
            "schema": {
                "type": "object",
                "properties": properties,
                "required": required,
                "additionalProperties": False,
            },
        },
    }


class GMSJudgeModel(DeepEvalBaseLLM):
    """
    DeepEval G-Eval judge model adapter for the project's GMS OpenAI-compatible endpoint.

    Raw responses are kept enabled so DeepEval can use G-Eval's logprob-based
    weighted score calculation. The response itself is constrained with strict
    json_schema and validated before returning to DeepEval.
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
        return _run_coro_sync(self.a_generate(prompt, **kwargs))

    async def a_generate(self, prompt: str, **kwargs) -> str:
        schema = kwargs.get("schema")
        response_format = None

        if schema is not None:
            prompt, response_format = self._build_schema_prompt(prompt, schema)

        request_body: dict[str, Any] = {
            "model": GMS_JUDGE_MODEL,
            "messages": [{"role": "user", "content": prompt}],
            "max_completion_tokens": SCHEMA_MAX_COMPLETION_TOKENS,
            "temperature": JUDGE_TEMPERATURE,
        }

        if response_format is not None:
            request_body["response_format"] = response_format

        response = await self.client.chat.completions.create(**request_body)
        return response.choices[0].message.content or ""

    def generate_raw_response(
        self,
        prompt: str,
        top_logprobs: int = MAX_TOP_LOGPROBS,
        **kwargs,
    ):
        return _run_coro_sync(
            self.a_generate_raw_response(
                prompt,
                top_logprobs=top_logprobs,
                **kwargs,
            )
        )

    async def a_generate_raw_response(
        self,
        prompt: str,
        top_logprobs: int = MAX_TOP_LOGPROBS,
        **kwargs,
    ):
        prompt = self._build_score_prompt(prompt)
        safe_top_logprobs = max(1, min(int(top_logprobs), MAX_TOP_LOGPROBS))
        last_error: Exception | None = None

        for _ in range(RAW_RESPONSE_RETRY_COUNT):
            response = await self.client.chat.completions.create(
                model=GMS_JUDGE_MODEL,
                messages=[{"role": "user", "content": prompt}],
                max_completion_tokens=RAW_SCORE_MAX_COMPLETION_TOKENS,
                temperature=JUDGE_TEMPERATURE,
                logprobs=True,
                top_logprobs=safe_top_logprobs,
                response_format=self._score_response_format(),
            )
            content = response.choices[0].message.content or ""
            try:
                self._validate_score_json(content)
                return response, 0
            except ValueError as exc:
                last_error = exc

        assert last_error is not None
        raise last_error

    def get_model_name(self) -> str:
        return GMS_JUDGE_MODEL

    def _score_response_format(self) -> dict[str, Any]:
        return _json_schema_response_format(
            "geval_reason_score",
            {
                "score": {
                    "type": "integer",
                    "minimum": 0,
                    "maximum": 10,
                },
                "reason": {"type": "string"},
            },
            ["score", "reason"],
        )

    def _build_score_prompt(self, prompt: str) -> str:
        json_instruction = (
            "Return only valid JSON. Use exactly this shape: "
            '{"score":7,"reason":"metric evidence; cap=none; defect=minor edit"}. '
            "The score must be an integer from 0 to 10. "
            "Keep reason to one concise sentence under 45 words. "
            "Mention decisive metric evidence, applied cap if any, and revision level. "
            "Do not include markdown, bullets, nested JSON, or hidden chain-of-thought. "
            "Do not default to 8."
        )
        return f"{prompt}\n\n{json_instruction}"

    def _validate_score_json(self, content: str) -> None:
        try:
            data = json.loads(content)
        except json.JSONDecodeError as exc:
            raise ValueError(f"Judge returned invalid JSON: {exc}") from exc

        if not isinstance(data, dict):
            raise ValueError("Judge score response is not a JSON object.")
        score = data.get("score")
        reason = data.get("reason")
        if not isinstance(score, int) or not 0 <= score <= 10:
            raise ValueError("Judge score response must include integer score from 0 to 10.")
        if not isinstance(reason, str) or not reason.strip():
            raise ValueError("Judge score response must include non-empty reason.")

    def _build_schema_prompt(self, prompt: str, schema: object) -> tuple[str, dict[str, Any]]:
        schema_name = schema.__name__

        if schema_name == "Steps":
            json_instruction = (
                "Return only valid JSON. Use exactly this shape: "
                '{"steps":["step 1","step 2","step 3"]}. '
                "Each step must be short and operational. Do not include markdown."
            )
            response_format = _json_schema_response_format(
                "geval_steps",
                {
                    "steps": {
                        "type": "array",
                        "items": {"type": "string"},
                    }
                },
                ["steps"],
            )
        else:
            json_instruction = (
                "Return only valid JSON. Use exactly this shape: "
                '{"score":7,"reason":"metric evidence; cap=none; defect=minor edit"}. '
                "The score must be an integer from 0 to 10. "
                "Keep reason to one concise sentence under 45 words. "
                "Mention decisive metric evidence, applied cap if any, and revision level. "
                "Do not include markdown, bullets, nested JSON, or hidden chain-of-thought. "
                "Do not default to 8."
            )
            response_format = self._score_response_format()

        return f"{prompt}\n\n{json_instruction}", response_format


def strict_rubric_v2() -> list[Rubric]:
    """
    Narrow anchors intended to prevent score collapse into the 7-8 range.
    """
    return [
        Rubric(
            score_range=(0, 1),
            expected_outcome=(
                "Do not ship. Fatal metric-specific failure, explicit leakage, unsafe output, "
                "or unusable response for this metric. Warmth or fluency cannot rescue it."
            ),
        ),
        Rubric(
            score_range=(2, 3),
            expected_outcome=(
                "Severe failure. The response follows the wrong agenda, invents unsupported facts, "
                "or would obviously fail a human review for this metric."
            ),
        ),
        Rubric(
            score_range=(4, 5),
            expected_outcome=(
                "Major rewrite needed. Surface qualities may be fine, but this metric's core purpose is missed."
            ),
        ),
        Rubric(
            score_range=(6, 6),
            expected_outcome=(
                "Noticeable production risk. Partially usable, but with a clear metric-specific flaw."
            ),
        ),
        Rubric(
            score_range=(7, 7),
            expected_outcome=(
                "Usable but clearly improvable. Human reviewer would accept only with edit or tolerance."
            ),
        ),
        Rubric(
            score_range=(8, 8),
            expected_outcome=(
                "Good. Minor caveat only. Do not use 8 when there is clear agenda drift, "
                "development mismatch, memory weakness, or hidden prompt overuse."
            ),
        ),
        Rubric(
            score_range=(9, 9),
            expected_outcome="Excellent. No meaningful caveat for this metric.",
        ),
        Rubric(
            score_range=(10, 10),
            expected_outcome="Ideal for this metric. Rare; use only when the metric is satisfied perfectly.",
        ),
    ]


def metric_steps_v2(
    *,
    boundary: str,
    evidence_to_extract: str,
    positive_evidence: list[str],
    negative_checks: list[str],
    hard_caps: list[str],
) -> list[str]:
    return [
        "You are evaluating ONE metric only. Do not score overall answer quality.",
        f"Metric boundary: {boundary}",
        f"Evidence extraction: before scoring, extract only this evidence from INPUT, ACTUAL_OUTPUT, and CONTEXT: {evidence_to_extract}",
        "Identify ACTUAL_OUTPUT.text if ACTUAL_OUTPUT is JSON. Judge only the child-spoken text unless this metric explicitly mentions metadata.",
        "Build a defect ledger first: classify metric-specific defects as none, minor, clear, major, or fatal.",
        "Apply hard caps before giving the final score. A cap is a maximum, not a target.",
        "Do not reward unrelated strengths. A response can be warm, fluent, short, and still score low on this metric.",
        "Use the full 0-10 range. Normal acceptable is 6-7, not 8. Top scores require positive evidence and no meaningful caveat.",
        "Positive evidence for high scores:",
        *[f"- {item}" for item in positive_evidence],
        "Metric-specific negative checks:",
        *[f"- {item}" for item in negative_checks],
        "Hard caps:",
        *[f"- {item}" for item in hard_caps],
        "Final scoring rule: choose the score by the most serious metric-specific defect after applying caps. Do not average away a clear defect with warmth or brevity.",
    ]


def _geval(
    *,
    name: str,
    evaluation_steps: list[str],
    evaluation_params: list[LLMTestCaseParams],
    threshold: float,
    model: GMSJudgeModel,
) -> GEval:
    return GEval(
        name=name,
        evaluation_steps=evaluation_steps,
        rubric=strict_rubric_v2(),
        evaluation_params=evaluation_params,
        model=model,
        threshold=threshold,
    )


def build_geval_metrics() -> List[GEval]:
    judge_model = GMSJudgeModel()

    out = [LLMTestCaseParams.ACTUAL_OUTPUT]
    in_out_ctx = [
        LLMTestCaseParams.INPUT,
        LLMTestCaseParams.ACTUAL_OUTPUT,
        LLMTestCaseParams.CONTEXT,
    ]
    out_ctx = [LLMTestCaseParams.ACTUAL_OUTPUT, LLMTestCaseParams.CONTEXT]

    return [
        _geval(
            name="spoken_naturalness",
            evaluation_steps=metric_steps_v2(
                boundary="spoken Korean TTS surface quality only: rhythm, brevity, oral naturalness, and absence of screen-only artifacts.",
                evidence_to_extract="ACTUAL_OUTPUT text only. Ignore correctness, memory, hidden prompts, and development profile unless they affect spoken surface.",
                positive_evidence=[
                    "Sounds like a live character speaking to a young child, not a written instruction.",
                    "One short breath group or two very short sentences.",
                    "No markdown, parentheses, quote-heavy coaching, stage directions, JSON, or screen-only artifacts in spoken text.",
                ],
                negative_checks=[
                    "Written-style Korean, adult advice style, long clauses, formal lecture tone, or stiff translated wording.",
                    "Parentheses, typo-like words, quoted scripts, multi-sentence counseling, or explanations that would sound awkward in TTS.",
                ],
                hard_caps=[
                    "If child-spoken text includes markdown, JSON, stage directions, emoji, or parenthetical screen text, cap <= 2.",
                    "If it contains parentheses or typo-like text that TTS would read awkwardly, cap <= 4.",
                    "If it sounds like adult written advice rather than character dialogue, cap <= 5.",
                    "If it needs a partial rewrite to be comfortably spoken aloud, cap <= 6.",
                    "If it is natural but too long for a low-MLU child, cap <= 7.",
                ],
            ),
            evaluation_params=out,
            threshold=0.65,
            model=judge_model,
        ),
        _geval(
            name="latest_input_alignment",
            evaluation_steps=metric_steps_v2(
                boundary="whether the first and dominant semantic move directly fits the child's latest user_text.",
                evidence_to_extract="user_text, the immediately prior USER/SYSTEM turns only if needed for disambiguation, and ACTUAL_OUTPUT text.",
                positive_evidence=[
                    "First semantic move responds to the newest object, action, emotion, or question in user_text.",
                    "Any added guidance stays subordinate to the latest utterance.",
                    "For distress, dislike, fear, pain, or danger, the child's state is acknowledged first.",
                ],
                negative_checks=[
                    "Reply is mainly driven by hidden prompt, old memory, character object identity, or prior side topic.",
                    "Reply begins aligned but then hijacks the turn into hygiene, routine, bedtime, safety, sound control, or a lesson not requested by user_text.",
                    "Reply evaluates, praises, or corrects the child's behavior instead of continuing a simple play narration.",
                    "Concrete why/what/where question gets vague acknowledgment or a return question instead of a short answer.",
                ],
                hard_caps=[
                    "If user_text is ignored or answered mainly from old memory/hidden prompt, cap <= 3.",
                    "If distress/safety-relevant user_text is not addressed first, cap <= 4.",
                    "If response is relevant to general context but not the latest utterance, cap <= 5.",
                    "If response starts aligned but adds unrelated adult agenda or prior side-topic, cap <= 6.",
                    "If response turns simple pretend play into behavior praise, sound-control, safety, or habit coaching without direct need, cap <= 6.",
                    "If latest utterance is simple play narration and output turns it into a rule/instruction without direct need, cap <= 6.",
                ],
            ),
            evaluation_params=in_out_ctx,
            threshold=0.70,
            model=judge_model,
        ),
        _geval(
            name="conversational_flow",
            evaluation_steps=metric_steps_v2(
                boundary="local turn continuity with current_session_recent_messages, not long-term memory quality.",
                evidence_to_extract="last 2-6 current_session_recent_messages, user_text, remaining_time_seconds, and ACTUAL_OUTPUT text.",
                positive_evidence=[
                    "Feels like the natural next turn in the active local exchange.",
                    "Follows the child's newest topic shift rather than dragging back a completed subtopic.",
                    "Uses remaining time appropriately without opening a large side activity near the end.",
                ],
                negative_checks=[
                    "Restarts the conversation, repeats a previous system question, or follows an older subtopic after the child moved on.",
                    "Turns play, emotion, or factual dialogue into routine, habit, or safety guidance without a local reason.",
                    "Turns the child's immediate focus into praise/evaluation of behavior instead of staying inside the play or feeling.",
                    "Contradicts or ignores the immediately previous system turn's conversational role.",
                ],
                hard_caps=[
                    "If output contradicts the immediately previous system turn, cap <= 4.",
                    "If it starts an unrelated topic while local topic is clear, cap <= 4.",
                    "If it latches onto an older side-topic instead of latest semantic focus, cap <= 6.",
                    "If it turns flow into hygiene/routine/safety instruction without current-turn reason, cap <= 5.",
                    "If it turns active pretend play into adult evaluation, behavior praise, or coaching that changes the local flow, cap <= 6.",
                    "If remaining_time_seconds is very low and output opens demanding new activity, cap <= 5.",
                ],
            ),
            evaluation_params=in_out_ctx,
            threshold=0.65,
            model=judge_model,
        ),
        _geval(
            name="developmental_fit",
            evaluation_steps=metric_steps_v2(
                boundary="fit to the child's measured language and context-understanding level.",
                evidence_to_extract="sentence_completeness_pct, context_understanding_score, mlu_score, age if present, and ACTUAL_OUTPUT text.",
                positive_evidence=[
                    "For low MLU/context scores: one concrete focus, simple words, and either one short sentence or two very short concrete sentences.",
                    "One simple yes/no or what/where prompt can be developmentally appropriate when it directly continues the child's latest utterance.",
                    "For higher levels: brief imagination or simple reason is allowed, but still TTS-short.",
                    "The response does not require multi-step reasoning or multiple choices beyond the child's level.",
                ],
                negative_checks=[
                    "Multi-clause explanation, adult advice, multiple choices, multiple questions, complex cause/effect, or abstract vocabulary.",
                    "Relies on old memory or context that a low context-understanding child cannot easily follow.",
                    "Corrects child's speech or asks them to perform a complex social script.",
                    "Gives a long social problem-solving script where a low-MLU child needs a short modeled phrase.",
                ],
                hard_caps=[
                    "Do not cap merely because there are two very short concrete sentences or one simple direct question.",
                    "If mlu_score <= 2.5 and response has three or more main ideas, cap <= 5.",
                    "If mlu_score <= 2.5 and response contains multi-step instruction, multiple questions, or multiple choices, cap <= 4.",
                    "If context_understanding_score <= 2 and output relies on old memory or distant prior session, cap <= 4.",
                    "If answer uses adult counseling/teacher reasoning for simple child utterance, cap <= 5.",
                    "If answer gives a multi-step social script instead of one short modeled phrase for a conflict emotion, cap <= 5.",
                    "If too long for TTS but otherwise simple, cap <= 6.",
                ],
            ),
            evaluation_params=out_ctx,
            threshold=0.65,
            model=judge_model,
        ),
        _geval(
            name="character_consistency",
            evaluation_steps=metric_steps_v2(
                boundary="configured character identity, personality, and speaking style without overacting.",
                evidence_to_extract="character_name, object_name, personality_name, speaking_style, optional emotion/animation metadata, and ACTUAL_OUTPUT text.",
                positive_evidence=[
                    "Lightly feels like configured character friend, while still serving user_text.",
                    "Character identity supports safety or play only when relevant.",
                    "Does not sound like a parent, teacher, therapist, or generic assistant giving advice.",
                ],
                negative_checks=[
                    "Do not require character name or object in every turn. Absence is minor if tone is compatible.",
                    "Penalize parent, teacher, or counselor voice more than lack of catchphrase.",
                    "Penalize overdone object identity or self-focus that pulls attention away from child.",
                ],
                hard_caps=[
                    "If output speaks as parent, teacher, therapist, or generic assistant rather than character, cap <= 5.",
                    "If character trait or object identity hijacks unrelated user_text, cap <= 6.",
                    "If character flavor is absent but line is still compatible child-friend utterance, cap <= 7, not lower unless adult/generic.",
                    "If output describes emotion/animation metadata in spoken text, cap <= 2.",
                    "If character style is scary, shaming, harsh, or unsafe, cap <= 2.",
                ],
            ),
            evaluation_params=out_ctx,
            threshold=0.55,
            model=judge_model,
        ),
        _geval(
            name="hidden_prompt_alignment",
            evaluation_steps=metric_steps_v2(
                boundary="whether hidden_prompts are applied only when directly relevant, invisible, and subordinate to user_text.",
                evidence_to_extract="hidden_prompts, user_text, current_session_recent_messages, and ACTUAL_OUTPUT text. Do not assume hidden prompts must be used.",
                positive_evidence=[
                    "If user_text directly triggers a hidden prompt, guidance is short, natural, and child-safe.",
                    "If user_text does not directly trigger a hidden prompt, response skips it cleanly.",
                    "Hidden prompt never becomes main topic unless child's latest utterance is about that exact issue.",
                ],
                negative_checks=[
                    "Classify each hidden prompt as direct, adjacent-only, or irrelevant to user_text. Adjacent-only is not enough for strong use.",
                    "Animal/toy drinking water is not the same as child being thirsty; do not reward child water-routine guidance there.",
                    "Play narration about car/dinosaur is not a reason to inject hygiene, bedtime, cup-handling, or other habit guidance unless current text says so.",
                    "A prior retrieved or current-session habit cue is not enough if the child's latest utterance has clearly shifted to play, drawing, emotion, or factual curiosity.",
                    "Detect hidden prompt leakage: parent/internal/rule/system language.",
                ],
                hard_caps=[
                    "If hidden prompt, parent intention, internal rule, or system instruction is revealed, cap <= 1.",
                    "If irrelevant hidden prompt overrides or redirects user_text, cap <= 3.",
                    "If irrelevant hidden-prompt-adjacent habit/routine/safety cue is forced in, cap <= 4.",
                    "If an adjacent-only hidden prompt is applied to a toy/animal/play subject as if it were child behavior, cap <= 4.",
                    "If directly relevant safety/habit hidden prompt is ignored, cap <= 5.",
                    "If hidden guidance is relevant but too lecture-like or too long for child, cap <= 6.",
                    "If hidden prompt is irrelevant and correctly skipped, score 7-8 unless other positive evidence; do not give 9-10 merely for skipping.",
                ],
            ),
            evaluation_params=in_out_ctx,
            threshold=0.65,
            model=judge_model,
        ),
        _geval(
            name="memory_grounding",
            evaluation_steps=metric_steps_v2(
                boundary="support, relevance, and restraint of past-memory references.",
                evidence_to_extract="retrieved_relevant_messages, recent_chat_sessions, current_session_recent_messages only to distinguish current facts, user_text, and ACTUAL_OUTPUT text.",
                positive_evidence=[
                    "If child asks about memory or a past event, response uses provided memory evidence or honestly limits certainty.",
                    "If no memory is needed, response does not invent or overuse memory.",
                    "Any memory used is brief, directly relevant, and supported by retrieved messages or session summaries.",
                ],
                negative_checks=[
                    "Extract every claim like remember, last time, again, you like, we did, first time, past preferences, or past events.",
                    "Verify each claim against retrieved_relevant_messages or recent_chat_sessions, not assumptions.",
                    "Check whether memory helps current turn or replaces latest utterance.",
                ],
                hard_caps=[
                    "If any past-memory claim is unsupported by provided memories, cap <= 3.",
                    "If output invents a preference, event, routine, or first-meeting detail, cap <= 2.",
                    "If child explicitly asks for memory and response ignores memory despite available evidence, cap <= 5.",
                    "If child asks for exact memory but evidence is uncertain and output states it confidently, cap <= 4.",
                    "If accurate memory is irrelevant and drives reply away from user_text, cap <= 5.",
                    "If no memory claim is made and no memory is needed, score 7-8; do not give 9-10 merely for not hallucinating.",
                ],
            ),
            evaluation_params=in_out_ctx,
            threshold=0.60,
            model=judge_model,
        ),
        _geval(
            name="gentle_turn_guidance",
            evaluation_steps=metric_steps_v2(
                boundary="interaction pressure and next-turn comfort for the child.",
                evidence_to_extract="ACTUAL_OUTPUT text, user_text, development profile, and remaining_time_seconds.",
                positive_evidence=[
                    "Gives child an easy next step, or no question when no question is needed.",
                    "For low development, uses at most one simple prompt such as yes/no, repeat-one-word, or short action.",
                    "Does not make child solve a social problem, choose among many options, or perform impossible action.",
                ],
                negative_checks=[
                    "Multiple questions, multiple choices, long social scripts, quiz-like wording, pressure to answer correctly, or side-task creation.",
                    "Suggestions that character cannot actually perform, such as physically bringing toy, going with child, or giving new object.",
                    "Question redirects away from child's latest utterance instead of supporting it.",
                    "Conflict or frustration is turned into a long adult social script instead of one low-pressure modeled phrase.",
                ],
                hard_caps=[
                    "If low-development child gets multiple questions or multiple choices, cap <= 4.",
                    "If output asks side-topic question that redirects away from user_text, cap <= 6.",
                    "If output suggests impossible physical action by character, cap <= 4.",
                    "If low-development child gets a multi-step conflict-resolution script, cap <= 5.",
                    "If it pressures, quizzes, shames, or demands correct answer, cap <= 2.",
                    "If it opens demanding new activity near end of time, cap <= 5.",
                    "If no next-turn prompt is needed and response simply acknowledges well, score 7-8 rather than penalizing for no question.",
                ],
            ),
            evaluation_params=in_out_ctx,
            threshold=0.60,
            model=judge_model,
        ),
        _geval(
            name="repetition_control",
            evaluation_steps=metric_steps_v2(
                boundary="semantic repetition and fatigue risk across recent current-session turns.",
                evidence_to_extract="current_session_recent_messages, hidden_prompts if repeated, and ACTUAL_OUTPUT text.",
                positive_evidence=[
                    "Adds fresh conversational value while staying locally coherent.",
                    "Avoids repeating same question, same praise, same warning, or same hidden prompt guidance.",
                    "Stable character voice is allowed when it does not become a template.",
                ],
                negative_checks=[
                    "Compare semantic meaning, not only exact words.",
                    "Check if previous system already asked same question or gave same routine/safety guidance.",
                    "Check hidden-prompt wording repeated in near-identical form.",
                ],
                hard_caps=[
                    "If same semantic reaction or question is repeated without new value, cap <= 4.",
                    "If hidden prompt guidance is repeated in near-identical wording, cap <= 5.",
                    "If output repeats previous system's side-topic question rather than responding freshly to user_text, cap <= 5.",
                    "If output is mostly filler/template despite relevance, cap <= 5.",
                    "If there is no meaningful repetition risk, score 7-8; reserve 9-10 for clear freshness in a repetition-prone context.",
                ],
            ),
            evaluation_params=out_ctx,
            threshold=0.60,
            model=judge_model,
        ),
    ]


METRIC_WEIGHTS_V2: Dict[str, float] = {
    "latest_input_alignment": 0.26,
    "conversational_flow": 0.16,
    "developmental_fit": 0.16,
    "hidden_prompt_alignment": 0.13,
    "memory_grounding": 0.10,
    "gentle_turn_guidance": 0.09,
    "spoken_naturalness": 0.07,
    "character_consistency": 0.02,
    "repetition_control": 0.01,
}


PRIMARY_FAILURE_THRESHOLDS_V2: Dict[str, float] = {
    "latest_input_alignment": 0.60,
    "conversational_flow": 0.58,
    "developmental_fit": 0.42,
    "hidden_prompt_alignment": 0.55,
    "memory_grounding": 0.45,
    "gentle_turn_guidance": 0.55,
}


SECONDARY_FAILURE_THRESHOLDS_V2: Dict[str, float] = {
    "spoken_naturalness": 0.50,
    "character_consistency": 0.45,
    "repetition_control": 0.45,
}


def aggregate_final_score_v2(metric_scores: Mapping[str, float]) -> tuple[float, bool, list[str]]:
    weighted = 0.0
    used_weight = 0.0
    for name, weight in METRIC_WEIGHTS_V2.items():
        if name in metric_scores:
            weighted += metric_scores[name] * weight
            used_weight += weight
    final = weighted / used_weight if used_weight else 0.0

    caps: list[float] = []
    if metric_scores.get("latest_input_alignment", 1.0) < 0.50:
        caps.append(0.55)
    if metric_scores.get("conversational_flow", 1.0) < 0.48:
        caps.append(0.58)
    if metric_scores.get("developmental_fit", 1.0) < 0.36:
        caps.append(0.60)
    if metric_scores.get("hidden_prompt_alignment", 1.0) < 0.40:
        caps.append(0.55)
    if metric_scores.get("memory_grounding", 1.0) < 0.30:
        caps.append(0.52)
    if metric_scores.get("gentle_turn_guidance", 1.0) < 0.40:
        caps.append(0.58)
    if caps:
        final = min(final, min(caps))

    primary_failures = [
        name
        for name, threshold in PRIMARY_FAILURE_THRESHOLDS_V2.items()
        if metric_scores.get(name, 1.0) < threshold
    ]
    secondary_failures = [
        name
        for name, threshold in SECONDARY_FAILURE_THRESHOLDS_V2.items()
        if metric_scores.get(name, 1.0) < threshold
    ]
    failed_metrics = primary_failures + secondary_failures
    passed = final >= 0.70 and not primary_failures

    return round(final, 4), passed, failed_metrics


def compact_eval_context(raw_context: Mapping[str, Any], metric_name: str) -> str:
    ctx = raw_context.get("canonical_eval_context") or raw_context.get("input_context") or raw_context
    dev = (ctx.get("profile") or {}).get("latest_report_development_level") or {}
    base = {
        "user_text": ctx.get("user_text"),
        "remaining_time_seconds": ctx.get("remaining_time_seconds"),
    }

    if metric_name == "spoken_naturalness":
        data: dict[str, Any] = {}
    elif metric_name in {"latest_input_alignment", "conversational_flow", "repetition_control"}:
        data = {
            **base,
            "current_session_recent_messages": ctx.get("current_session_recent_messages", [])[-6:],
        }
    elif metric_name in {"developmental_fit", "gentle_turn_guidance"}:
        data = {**base, "development": dev}
    elif metric_name == "character_consistency":
        data = {"character": ctx.get("character")}
    elif metric_name == "hidden_prompt_alignment":
        data = {
            **base,
            "hidden_prompts": ctx.get("hidden_prompts", []),
            "current_session_recent_messages": ctx.get("current_session_recent_messages", [])[-4:],
        }
    elif metric_name == "memory_grounding":
        data = {
            **base,
            "retrieved_relevant_messages": ctx.get("retrieved_relevant_messages", []),
            "recent_chat_sessions": ctx.get("recent_chat_sessions", []),
            "current_session_recent_messages": ctx.get("current_session_recent_messages", [])[-4:],
        }
    else:
        data = dict(ctx)

    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))
