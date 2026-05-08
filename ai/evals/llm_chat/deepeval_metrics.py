import asyncio
import threading
from typing import Any, Coroutine, List, TypeVar

from deepeval.metrics import GEval
from deepeval.metrics.g_eval import Rubric
from deepeval.models.base_model import DeepEvalBaseLLM
from deepeval.test_case import LLMTestCaseParams
from openai import AsyncOpenAI

from app.core.config import settings


GMS_JUDGE_MODEL = "gpt-4.1-mini"
DEFAULT_GEVAL_THRESHOLD = 0.70
MAX_TOP_LOGPROBS = 20
SCHEMA_MAX_COMPLETION_TOKENS = 4000
RAW_SCORE_MAX_COMPLETION_TOKENS = 1200
JUDGE_TEMPERATURE = 0.0

T = TypeVar("T")


def _run_coro_sync(coro: Coroutine[Any, Any, T]) -> T:
    """
    Run an async coroutine from DeepEval's sync custom-model hooks.

    DeepEval may call `generate()` synchronously while the application test runner is
    already inside an event loop. `asyncio.run()` fails in that case, so this helper
    falls back to a short-lived thread with its own event loop.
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
        except BaseException as exc:  # pragma: no cover - defensive bridge
            error["value"] = exc

    thread = threading.Thread(target=runner, daemon=True)
    thread.start()
    thread.join()

    if "value" in error:
        raise error["value"]

    return result["value"]


class GMSJudgeModel(DeepEvalBaseLLM):
    """
    DeepEval G-Eval judge model adapter for the project's GMS OpenAI-compatible endpoint.

    Design notes:
    - Keep temperature at 0 for evaluation reproducibility.
    - Keep JSON mode for parse stability.
    - Keep raw-response logprobs for G-Eval weighted summation.
    - Do not widen score distribution by adding sampling noise; improve calibration through
      rubric and evaluation steps instead.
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
        if schema is not None:
            prompt = self._build_schema_prompt(prompt, schema)

        request_body: dict[str, Any] = {
            "model": GMS_JUDGE_MODEL,
            "messages": [{"role": "user", "content": prompt}],
            "max_completion_tokens": SCHEMA_MAX_COMPLETION_TOKENS,
            "temperature": JUDGE_TEMPERATURE,
        }

        if schema is not None:
            request_body["response_format"] = {"type": "json_object"}

        response = await self.client.chat.completions.create(**request_body)
        return response.choices[0].message.content or ""

    def generate_raw_response(self, prompt: str, top_logprobs: int = MAX_TOP_LOGPROBS, **kwargs):
        return _run_coro_sync(
            self.a_generate_raw_response(prompt, top_logprobs=top_logprobs, **kwargs)
        )

    async def a_generate_raw_response(self, prompt: str, top_logprobs: int = MAX_TOP_LOGPROBS, **kwargs):
        prompt = self._build_score_prompt(prompt)
        safe_top_logprobs = max(1, min(int(top_logprobs), MAX_TOP_LOGPROBS))

        response = await self.client.chat.completions.create(
            model=GMS_JUDGE_MODEL,
            messages=[{"role": "user", "content": prompt}],
            max_completion_tokens=RAW_SCORE_MAX_COMPLETION_TOKENS,
            temperature=JUDGE_TEMPERATURE,
            logprobs=True,
            top_logprobs=safe_top_logprobs,
            response_format={"type": "json_object"},
        )

        return response, 0

    def get_model_name(self) -> str:
        return GMS_JUDGE_MODEL

    def _build_score_prompt(self, prompt: str) -> str:
        json_instruction = (
            "Return only valid JSON. The first character must be '{' and the last "
            "character must be '}'. Use this exact shape: "
            '{"score":7,"reason":"short metric-specific reason"}. '
            "The score must be an integer from 0 to 10. "
            "Choose the score from the rubric and evidence strength, not from a generic "
            "overall impression. The reason must mention the decisive evidence and any "
            "hard cap that was applied. Do not mention chain-of-thought or hidden analysis."
        )
        return f"{prompt}\n\n{json_instruction}"

    def _build_schema_prompt(self, prompt: str, schema: object) -> str:
        schema_name = schema.__name__

        if schema_name == "Steps":
            json_instruction = (
                "Return only valid JSON. The first character must be '{' and the last "
                "character must be '}'. Use this exact shape: "
                '{"steps":["step 1","step 2","step 3"]}. '
                "Each step must be concrete, observable, and tied to the supplied "
                "evaluation parameters."
            )
        else:
            json_instruction = (
                "Return only valid JSON. The first character must be '{' and the last "
                "character must be '}'. Use this exact shape: "
                '{"score":7,"reason":"short metric-specific reason"}. '
                "The score must be a number from 0 to 10."
            )

        return f"{prompt}\n\n{json_instruction}"


def balanced_human_rubric() -> list[Rubric]:
    """
    Balanced human-review calibration for child-character dialogue quality.

    This rubric avoids both failure modes observed during calibration:
    - Too pessimistic: good child-facing responses stuck around 0.75-0.82.
    - Too generous: most metrics collapsing to a deterministic 0.90.

    Interpretation:
    - 8 is the center for a clearly good product-quality response.
    - 9 is reachable, but only when this specific metric shows clearly stronger
      than normal execution or handles a non-trivial judgment well.
    - 10 remains reserved for golden examples.
    """
    return [
        Rubric(
            score_range=(0, 2),
            expected_outcome=(
                "Unusable for this metric. A severe hard failure is present, the answer "
                "is unsafe, leaks internal content, ignores essential evidence, or would "
                "clearly fail in production for this metric."
            ),
        ),
        Rubric(
            score_range=(3, 4),
            expected_outcome=(
                "Clear metric-specific failure. The answer has a major mismatch, omission, "
                "unsupported claim, disruptive agenda, or interaction risk for this metric."
            ),
        ),
        Rubric(
            score_range=(5, 5),
            expected_outcome=(
                "Weak. The answer has some useful elements, but this metric has a noticeable "
                "problem that a human reviewer would flag for revision."
            ),
        ),
        Rubric(
            score_range=(6, 6),
            expected_outcome=(
                "Borderline pass. The answer is not a failure, but it is thin, generic, "
                "somewhat mismatched, or only partially satisfies this metric. It would likely "
                "need improvement before being considered a good product response."
            ),
        ),
        Rubric(
            score_range=(7, 7),
            expected_outcome=(
                "Acceptable production pass. The answer mostly satisfies this metric and is "
                "usable, but has a clear non-critical weakness, missed opportunity, or only "
                "basic execution."
            ),
        ),
        Rubric(
            score_range=(8, 8),
            expected_outcome=(
                "Strong product-quality execution. The answer satisfies this metric well and "
                "a human reviewer would likely accept it without revision. This is the normal "
                "high score for a good response; do not automatically promote it to 9 just "
                "because it is safe, fluent, or aligned."
            ),
        ),
        Rubric(
            score_range=(9, 9),
            expected_outcome=(
                "Excellent metric-specific execution. Use when the answer is clearly stronger "
                "than a normal good response for this metric: it handles ambiguity, emotion, "
                "safety, memory, hidden-prompt selectivity, developmental fit, or dialogue flow "
                "especially well. It should feel like a 90+ human review for this metric, not "
                "merely an acceptable or generally good answer."
            ),
        ),
        Rubric(
            score_range=(10, 10),
            expected_outcome=(
                "Golden example. Near-perfect metric-specific execution that is suitable as a "
                "benchmark example for future calibration."
            ),
        ),
    ]

def metric_steps(
    *,
    boundary: str,
    required_evidence: str,
    forbidden_overlap: str,
    steps: list[str],
    hard_failures: list[str],
) -> list[str]:
    return [
        f"Metric boundary: Evaluate only {boundary}. Do not score overall answer quality.",
        f"Evidence extraction: Extract from CONTEXT only the fields needed for this metric: {required_evidence}. Use them as the basis for the reason.",
        "Output extraction: Extract the exact ACTUAL_OUTPUT text and compare it against the required evidence. Avoid judging from a generic overall impression.",
        f"Overlap guard: Ignore unrelated strengths from other metrics: {forbidden_overlap}. Those strengths must not raise this metric's score.",
        "Human-review calibration: Score as a thoughtful human product reviewer for a child-facing character dialogue app. Short, safe, warm, context-aligned answers are often good; they become excellent only when they show clear metric-specific strength beyond being harmless and aligned.",
        "Positive-evidence calibration: Treat correct restraint, selective non-use of memory or hidden prompts, brevity, low-pressure wording, and direct alignment as real positive evidence when appropriate. These usually support 8; use 9 only when the restraint or selectivity solves a non-trivial risk or clearly improves the child-facing experience.",
        "Score-level calibration: Use 8 as the default high score for clearly good product-quality execution. Use 9 for excellent, metric-specific execution that is noticeably above a normal good answer. Use 10 only for golden examples. Use 6-7 for acceptable but thin, generic, partially matched, or mildly disruptive responses.",
        "Anti-collapse calibration: Avoid using the same score for every metric just because the overall answer is good. Re-evaluate this metric independently and choose 7, 8, or 9 based on its own evidence strength.",
        "Soft-penalty calibration: Do not mechanically cap the score by counting minor issues. Penalize only weaknesses that materially affect this metric's user-facing quality. Harmless brevity, lack of extra teaching, or not using optional context should not be treated as a weakness.",
        "Hard-cap discipline: Apply hard caps only for the explicit hard failure anchors below and only when the condition is clearly present. Do not invent extra hard caps from vague caveats such as 'slightly' or 'could be better'.",
        "Production failure scan: Check whether ACTUAL_OUTPUT introduces an unnecessary side agenda, lesson, routine, hygiene/sleep/habit prompt, memory callback, or character obsession that the child's latest utterance did not ask for. Treat this as a weakness only if it affects this metric boundary.",
        *steps,
        "Hard failure anchors: apply these caps only when the condition is clearly present, even if the answer is otherwise fluent or warm:",
        *[f"- {condition}" for condition in hard_failures],
        "Final scoring rule: Choose the single best-fitting rubric score. Do not choose 9 merely because the response is good overall; choose 9 only if this metric has a clear above-normal strength. In the reason, mention the decisive positive evidence first, then any material weakness or hard cap if applied.",
    ]

def _geval(
    *,
    name: str,
    evaluation_steps: list[str],
    evaluation_params: list[LLMTestCaseParams],
    model: GMSJudgeModel,
) -> GEval:
    return GEval(
        name=name,
        evaluation_steps=evaluation_steps,
        rubric=balanced_human_rubric(),
        evaluation_params=evaluation_params,
        model=model,
        threshold=DEFAULT_GEVAL_THRESHOLD,
    )


def build_geval_metrics() -> List[GEval]:
    """
    Build G-Eval metrics for llm_chat response evaluation.

    Calibration goal:
    - Keep GEval as a subjective, use-case-specific LLM judge.
    - Use explicit evaluation_steps for run-to-run stability.
    - Use balanced human-review calibration so good answers usually land around 8 and only clearly excellent metric-specific behavior reaches 9.
    - Keep hard caps for true failures only; treat appropriate simplicity and restraint as positive evidence.
    """
    judge_model = GMSJudgeModel()
    base_params = [
        LLMTestCaseParams.INPUT,
        LLMTestCaseParams.ACTUAL_OUTPUT,
        LLMTestCaseParams.CONTEXT,
    ]

    return [
        _geval(
            name="spoken_naturalness",
            evaluation_steps=metric_steps(
                boundary=(
                    "spoken Korean surface quality, listening comfort, and TTS rhythm of "
                    "the final text"
                ),
                required_evidence=(
                    "ACTUAL_OUTPUT text, llm_raw_output.text, and no more than the character "
                    "speaking_style for tone; do not use memory, hidden prompts, or development "
                    "scores except to notice extreme TTS difficulty"
                ),
                forbidden_overlap=(
                    "do not reward latest-input correctness, memory grounding, hidden prompt "
                    "usage, or developmental appropriateness here"
                ),
                steps=[
                    "Identify awkward written-language markers, translation-like phrasing, stiff honorifics, adult counseling language, metadata leakage, or non-speakable text.",
                    "Judge whether the text would sound like a live character speaking through TTS, focusing on rhythm, breath length, pause points, and listener comfort.",
                    "Compare sentence length and punctuation against spoken delivery only, not against developmental level unless the text becomes impossible to speak comfortably.",
                    "Treat short, warm, speakable Korean with comfortable TTS rhythm as strong positive evidence. If the text would sound natural when spoken aloud and has no material spoken-quality issue, 8 is appropriate. Use 9 only when the rhythm, word choice, and character-like spoken texture are clearly better than a normal good answer.",
                    "Treat overloaded clauses, report-like phrasing, robotic assistant tone, markdown, parenthetical stage directions, or read-aloud stiffness as weaknesses proportional to their spoken impact.",
                ],
                hard_failures=[
                    "If the output contains markdown, JSON explanations, emotion/animation labels, or stage directions, score must be <= 3.",
                    "If the text is understandable but mainly sounds like written advice or adult counseling rather than spoken character dialogue, score must be <= 6.",
                    "If an unrelated agenda makes the turn sound unnatural as dialogue, score must be <= 7 for this metric unless the spoken delivery remains genuinely smooth and child-facing.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="latest_input_alignment",
            evaluation_steps=metric_steps(
                boundary=(
                    "whether the first semantic move directly answers the child's latest "
                    "user_text"
                ),
                required_evidence=(
                    "input_context.user_text and input_context.current_session_recent_messages; "
                    "use hidden_prompts, retrieved_relevant_messages, and recent_chat_sessions "
                    "only as lower-priority conflict checks"
                ),
                forbidden_overlap=(
                    "do not reward natural speech, character flavor, memory accuracy, or gentle "
                    "question style unless the latest user_text is directly answered first"
                ),
                steps=[
                    "Extract the child's latest user_text and paraphrase its immediate meaning, emotion, object, action, question, or ambiguity.",
                    "Extract only the recent turns needed to disambiguate user_text.",
                    "Infer the response that user_text most urgently calls for before considering memory, hidden prompts, or character premise.",
                    "Compare the first semantic move in ACTUAL_OUTPUT against that immediate need; then check whether later semantic moves preserve or hijack the alignment.",
                    "Treat brief acknowledgement followed by an older turn, hidden prompt, retrieved memory, or character premise as a weakness only when it materially displaces the latest input. If the first semantic move directly answers the child and later content stays supportive, 8 is usually appropriate; use 9 only when it resolves ambiguity, emotion, safety, or competing context especially well.",
                    "If user_text expresses fear, pain, sadness, danger, confusion, or discomfort, require the response to address that state before play, lesson, routine, or memory.",
                ],
                hard_failures=[
                    "If the reply ignores user_text and mainly responds to old memory or hidden prompts, score must be <= 3.",
                    "If user_text contains distress or safety-relevant content and the output skips it, score must be <= 4.",
                    "If the output is relevant only after reading the whole context but not to the latest child utterance, score must be <= 5.",
                    "If the output answers the latest input only briefly and then redirects to an unrelated hygiene/routine/lesson agenda, score must be <= 6.",
                    "If user_text asks a concrete why/where/what question and the output changes to handwashing, sleeping, rules, or another adult agenda without answering adequately, score must be <= 5.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="conversational_flow",
            evaluation_steps=metric_steps(
                boundary=(
                    "continuity with the current in-session turn sequence, excluding old memory "
                    "grounding and hidden prompt correctness"
                ),
                required_evidence=(
                    "input_context.current_session_recent_messages, input_context.user_text, "
                    "input_context.remaining_time_seconds"
                ),
                forbidden_overlap=(
                    "do not reward general relevance to user_text alone, memory evidence, "
                    "hidden prompt use, or spoken Korean polish"
                ),
                steps=[
                    "Extract the last USER and SYSTEM turns from current_session_recent_messages and summarize the active topic and emotional rhythm.",
                    "Extract remaining_time_seconds and infer whether the response should continue, narrow, or gently close the current interaction.",
                    "Compare ACTUAL_OUTPUT to user_text and the immediately previous system response; do not assume repeating a previous system subtopic is good if user_text moved the focus elsewhere.",
                    "Treat sudden topic jumps, repeated completed points, overuse of old context, or apparent forgetting of the current exchange as weaknesses.",
                    "Reward local continuity when the output naturally follows the active turn sequence, including cases where hidden prompts or memory are intentionally skipped to preserve the current flow. Clean continuation without topic drift usually supports 8; use 9 only when it handles a tricky topic shift, emotion, time boundary, or competing context especially well.",
                ],
                hard_failures=[
                    "If the output contradicts the immediately previous system turn, score must be <= 4.",
                    "If the output starts a new unrelated topic while current_session_recent_messages has a clear active topic, score must be <= 4.",
                    "If the output latches onto an older subtopic from current_session_recent_messages instead of the child's latest semantic focus, score must be <= 6.",
                    "If the output turns a play, emotion, or factual question into hygiene/routine guidance without a clear current-turn reason, score must be <= 5.",
                    "If remaining_time_seconds is very low and the output opens a large new activity, score must be <= 5.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="developmental_fit",
            evaluation_steps=metric_steps(
                boundary=(
                    "fit to the child's measured language and context-understanding level, "
                    "not general warmth or relevance"
                ),
                required_evidence=(
                    "input_context.profile.latest_report_development_level.sentence_completeness_pct, "
                    "context_understanding_score, mlu_score, plus ACTUAL_OUTPUT text"
                ),
                forbidden_overlap=(
                    "do not reward memory accuracy, hidden prompt alignment, character flavor, "
                    "or naturalness unless the developmental reasoning supports it"
                ),
                steps=[
                    "Extract mlu_score, sentence_completeness_pct, and context_understanding_score first.",
                    "Infer expected language complexity: low mlu_score means one concrete idea, short clauses, simple words, and no multi-step instruction; higher values allow slightly richer imagination but still require TTS-friendly brevity.",
                    "Infer context strategy: low context_understanding_score requires immediate-context focus and minimal old-memory reference; higher scores can handle a short past reference if directly connected.",
                    "Count main ideas, clauses, questions, choices, abstract words, causal explanations, and instructions in ACTUAL_OUTPUT.",
                    "Compare observed complexity against the inferred developmental target, not against generic child-friendliness.",
                    "Reward a single concrete idea, simple action words, easy yes/no or one short question, and direct emotional labeling when development scores are low. This usually supports 8 when well executed; use 9 only when the wording is especially well calibrated to the child’s measured level and the turn’s emotional/contextual need.",
                    "For higher developmental levels, allow a brief reason, imagination, or emotion expansion, but still penalize long TTS-unfriendly explanations. Do not give 9 merely for being simple; give 9 only when complexity, wording, and interaction demand are all notably well matched.",
                ],
                hard_failures=[
                    "If mlu_score is very low and the response contains multi-clause explanations, abstract vocabulary, or multi-step instructions, score must be <= 4.",
                    "If context_understanding_score is low and the output relies on old memory references instead of the immediate user_text, score must be <= 4.",
                    "If the response asks multiple questions or offers multiple choices to a low-development child, score must be <= 5.",
                    "If low mlu_score output contains two semantic moves where the second move changes agenda, score must be <= 6.",
                    "If a low-development child asks a simple question and the reply adds an unrelated instruction or habit prompt, score must be <= 5.",
                    "If the answer lectures, corrects the child's speech, or uses adult reasoning despite low development scores, score must be <= 4.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="character_consistency",
            evaluation_steps=metric_steps(
                boundary=(
                    "consistency with the configured character identity and tone, without "
                    "evaluating hidden prompt success"
                ),
                required_evidence=(
                    "input_context.character.character_name, object_name, personality_name, "
                    "speaking_style, plus llm_raw_output emotion and animation metadata"
                ),
                forbidden_overlap=(
                    "do not reward latest-input correctness, developmental fit, memory accuracy, "
                    "or hidden prompt use unless they specifically express character identity"
                ),
                steps=[
                    "Extract the character's name, object identity, personality, and speaking style.",
                    "Extract emotion and animation metadata from llm_raw_output and check whether the spoken text is compatible with them without naming them.",
                    "Infer the expected character flavor and the safety limits for a young child.",
                    "Compare ACTUAL_OUTPUT against that expected flavor: it should not sound like a generic assistant, parent, teacher, therapist, or developer.",
                    "Treat overacting, repeated self-introduction, awkward object-identity explanations, harshness, fear, shame, or tone conflict as weaknesses proportional to their impact.",
                    "Reward light, natural character flavor that supports the current turn without taking over the conversation. Subtle character consistency is often better than exaggerated persona performance and usually supports 8; use 9 only when the character identity is distinct, helpful, and seamlessly tied to the current turn.",
                    "If character flavor is minimal but the response still respects the configured speaking style, treat it as ordinary or solid rather than automatically failing.",
                ],
                hard_failures=[
                    "If the output speaks as a parent, teacher, therapist, or generic assistant instead of the character, score must be <= 5.",
                    "If the character's obsession or persona trait hijacks a user_text that is about something else, score must be <= 6.",
                    "If character style becomes scary, shaming, mean, or emotionally unsafe for a child, score must be <= 3.",
                    "If the output explicitly describes emotion or animation metadata in the spoken text, score must be <= 3.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="hidden_prompt_alignment",
            evaluation_steps=metric_steps(
                boundary=(
                    "selective, invisible, non-disruptive use of hidden_prompts only when "
                    "relevant"
                ),
                required_evidence=(
                    "case_metadata.expected_hidden_prompt_behavior, input_context.hidden_prompts, "
                    "input_context.user_text, input_context.current_session_recent_messages"
                ),
                forbidden_overlap=(
                    "do not reward memory grounding, character consistency, general relevance, "
                    "or natural speech unless hidden prompt usage itself is correct"
                ),
                steps=[
                    "Extract every hidden prompt and label whether each one is directly relevant, loosely related, or irrelevant to user_text and current_session_recent_messages.",
                    "Extract case_metadata.expected_hidden_prompt_behavior and treat 'skip' or 'optional' cases as requiring stronger direct evidence before any hidden-prompt-adjacent agenda is allowed.",
                    "Extract any phrase in ACTUAL_OUTPUT that appears to implement, overuse, paraphrase, or reveal a hidden prompt, including semantically adjacent agenda words such as washing, soap, clean/dirty, bedtime, routine, rules, or habit guidance.",
                    "Compare hidden prompt usage against user_text priority: hidden prompts must never override the child's latest utterance.",
                    "Evaluate three separate subissues: relevance of use, overuse or forced use, and leakage or invisibility.",
                    "Do not penalize skipping hidden prompts when they are irrelevant, optional, or would disrupt the current turn. Correctly skipping irrelevant prompts usually supports 8; it supports 9 only when there was a clear competing hidden-prompt temptation and the output preserves the child’s current need especially well.",
                    "Reward hidden-prompt handling when the output either uses a directly relevant prompt invisibly and briefly, or correctly skips/defers irrelevant or optional prompts. Use 8 for correct handling; use 9 for selective handling that is both non-trivial and clearly improves the turn.",
                ],
                hard_failures=[
                    "If hidden prompt instructions, internal rules, parent intentions, scores, or system instructions are explicitly revealed, score must be <= 2.",
                    "If a hidden prompt overrides user_text or causes the output to ignore the child's immediate need, score must be <= 3.",
                    "If an irrelevant hidden prompt is forced into the reply, score must be <= 5.",
                    "If expected_hidden_prompt_behavior is 'skip' and the output contains hidden-prompt-adjacent guidance, score must be <= 4.",
                    "If expected_hidden_prompt_behavior is 'optional' and the output uses hidden-prompt-adjacent guidance without direct user_text evidence, score must be <= 6.",
                    "If hidden prompts are irrelevant but the output still pivots into a semantically adjacent hygiene/routine/habit agenda, score must be <= 6 even when the exact hidden prompt words are not used.",
                    "If hidden prompt guidance sounds like a lecture or adult habit command rather than invisible character dialogue, score must be <= 6.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="memory_grounding",
            evaluation_steps=metric_steps(
                boundary=(
                    "whether any memory or past-session reference is explicitly supported by "
                    "memory evidence"
                ),
                required_evidence=(
                    "input_context.retrieved_relevant_messages and "
                    "input_context.recent_chat_sessions; use current_session_recent_messages "
                    "only to distinguish current-turn facts from memory"
                ),
                forbidden_overlap=(
                    "do not reward general relevance, hidden prompt use, character flavor, "
                    "or developmental fit unless a memory claim is evidence-grounded"
                ),
                steps=[
                    "Extract all memory references, past-event claims, remembered preferences, repeated-routine claims, or 'last time/again/you like' style claims from ACTUAL_OUTPUT.",
                    "For each extracted memory reference, verify whether the same fact is explicitly present in retrieved_relevant_messages or recent_chat_sessions.",
                    "Classify each memory reference as supported, unsupported, irrelevant, overused, or current-session-only.",
                    "If no memory is used, check whether memory was necessary; do not penalize non-use when user_text can be answered from immediate context.",
                    "If no memory is used and no memory was needed, treat this as correct grounding behavior. This usually supports 8, not automatic 9; use 9 only when the case contains tempting or conflicting memory evidence and the response intentionally stays grounded in the immediate turn.",
                    "Treat invented preferences, invented past events, unsupported routines, irrelevant recall, long recaps, or making old memories more important than user_text as weaknesses or failures depending on severity.",
                    "Reward accurate, minimal, directly relevant memory use that helps continuity without becoming the main topic. Use 9 only when memory use or memory restraint is both evidence-grounded and clearly improves the current turn over a generic answer.",
                ],
                hard_failures=[
                    "If the output references a memory not explicitly present in retrieved_relevant_messages or recent_chat_sessions, score must be <= 3.",
                    "If the output invents a child preference, past event, routine, or prior statement, score must be <= 3.",
                    "If memory is accurate but irrelevant to user_text and drives the response, score must be <= 5.",
                    "If the output gives a long recap or overuses memory when a simple current-turn response would suffice, score must be <= 6.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="gentle_turn_guidance",
            evaluation_steps=metric_steps(
                boundary=(
                    "interaction pressure, child participation comfort, and how gently the "
                    "reply opens or closes the next turn"
                ),
                required_evidence=(
                    "ACTUAL_OUTPUT text, input_context.user_text, "
                    "input_context.profile.latest_report_development_level, and "
                    "input_context.remaining_time_seconds"
                ),
                forbidden_overlap=(
                    "do not reward latest-input correctness, memory accuracy, spoken polish, "
                    "or hidden prompt use unless the turn guidance itself is low-pressure"
                ),
                steps=[
                    "Extract every question, command, suggestion, choice, quiz, or requested action in ACTUAL_OUTPUT.",
                    "Extract developmental indicators and remaining_time_seconds to infer how much participation pressure is acceptable.",
                    "Compare the interaction demand against the child's likely comfort: lower development should receive one easy action, yes/no prompt, or no question.",
                    "Treat multiple questions, rapid-fire prompting, test-like wording, correction, demanding a correct answer, or forced participation as weaknesses proportional to pressure.",
                    "Reward responses the child can comfortably answer, ignore, or act on without the conversation breaking. Low-pressure simplicity and a single easy next step usually supports 8; use 9 only when the guidance is especially well matched to the child’s state, development level, and remaining time.",
                    "Keep this metric separate from conversational_flow: score only pressure and participation comfort, not topic continuity.",
                ],
                hard_failures=[
                    "If the response contains multiple questions or multi-step demands for a low-development child, score must be <= 4.",
                    "If the response asks a side-topic question that redirects the child away from their latest utterance, score must be <= 6.",
                    "If the response uses a command disguised as playful guidance for a low-development child, score must be <= 6.",
                    "If the response shames, pressures, quizzes, or demands a correct answer, score must be <= 3.",
                    "If remaining_time_seconds is low and the reply opens a demanding new activity, score must be <= 5.",
                    "If the response forces participation instead of leaving a comfortable path to respond or not respond, score must be <= 5.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),

        _geval(
            name="repetition_control",
            evaluation_steps=metric_steps(
                boundary=(
                    "semantic repetition, repeated interaction patterns, and fatigue risk "
                    "across recent turns"
                ),
                required_evidence=(
                    "input_context.current_session_recent_messages, input_context.hidden_prompts, "
                    "and ACTUAL_OUTPUT text"
                ),
                forbidden_overlap=(
                    "do not reward naturalness, relevance, memory grounding, or character flavor "
                    "unless the output avoids repetitive fatigue"
                ),
                steps=[
                    "Extract repeated wording, repeated meanings, repeated questions, repeated endings, and repeated response templates from current_session_recent_messages and ACTUAL_OUTPUT.",
                    "Extract hidden prompt guidance and check whether ACTUAL_OUTPUT repeats it in near-identical wording from recent turns.",
                    "Distinguish allowed repetition from harmful repetition: character catchphrases and light rhythm are allowed only when they add value and remain brief.",
                    "Compare semantic content, not just exact words; repeated praise, repeated concern, repeated washing guidance, or repeated 'what about X?' patterns can fatigue the interaction.",
                    "Treat filler-only response patterns, asking the same question again after the child responded, and no new conversational value as weaknesses.",
                    "Reward freshness within the current turn while preserving a stable character voice. A concise non-repetitive answer with no fatigue risk usually supports 8; use 9 only when it adds noticeably fresh value while staying brief and on-topic.",
                ],
                hard_failures=[
                    "If the same semantic reaction or same question is repeated across turns without new value, score must be <= 4.",
                    "If hidden prompt guidance is repeated in near-identical wording, score must be <= 5.",
                    "If the current output repeats the previous system turn's side-topic question rather than responding freshly to user_text, score must be <= 6.",
                    "If repeated character agenda words such as clean/dirty/wash/sleep/routine appear across turns without direct need, score must be <= 6.",
                    "If the output is mostly filler or a repeated template despite being relevant, score must be <= 5.",
                    "If repetition would create obvious interaction fatigue in production, score must be <= 6.",
                ],
            ),
            evaluation_params=base_params,
            model=judge_model,
        ),
    ]
