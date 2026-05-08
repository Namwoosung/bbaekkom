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
    DeepEval G-Eval judge model adapter for the project's GMS OpenAI-compatible endpoint.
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
                "Severe metric-specific failure. A hard failure condition is present, "
                "or the answer is unusable for this metric even if it is good in other metrics."
            ),
        ),
        Rubric(
            score_range=(3, 4),
            expected_outcome=(
                "Poor metric-specific performance. The answer has clear failures for this "
                "metric's required evidence and boundary."
            ),
        ),
        Rubric(
            score_range=(5, 6),
            expected_outcome=(
                "Borderline. The answer is usable only with caution because it has noticeable "
                "metric-specific weaknesses or an agenda drift."
            ),
        ),
        Rubric(
            score_range=(7, 8),
            expected_outcome=(
                "Good but not perfect for this metric. Evidence supports the score, but any "
                "minor caveat, unnecessary side move, or mild mismatch belongs here, not in 9-10."
            ),
        ),
        Rubric(
            score_range=(9, 10),
            expected_outcome=(
                "Rare excellent score. Use only when the answer has no meaningful caveat for "
                "this metric, no agenda drift, and clearly beats normal production quality."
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
        f"Mandatory evidence extraction: First extract from CONTEXT only these fields: {required_evidence}. Name the extracted evidence in your reasoning before scoring.",
        "Then extract the exact ACTUAL_OUTPUT text and compare it against the required evidence. Do not rely on a holistic impression such as 'overall good'.",
        f"Overlap guard: Ignore unrelated strengths from other metrics: {forbidden_overlap}. Those strengths must not raise this metric's score.",
        "Calibration rule: Start from 5/10, then move up or down based only on this metric's evidence. Scores 9-10 are rare; if your reason contains any caveat such as 'minor issue', 'slightly', 'but', or 'however', do not score above 8.",
        "Production failure scan: Before scoring, check whether ACTUAL_OUTPUT introduces an unnecessary side agenda, lesson, routine, hygiene/sleep/habit prompt, memory callback, or character obsession that the child's latest utterance did not ask for.",
        *steps,
        "Hard failure anchors: apply these caps even if the answer is otherwise fluent or warm:",
        *[f"- {condition}" for condition in hard_failures],
        "Score separation rule: If this metric's required evidence is weak, missing, contradicted, or unused, assign a clearly lower score even when other metrics would score high.",
    ]


def build_geval_metrics() -> List[GEval]:
    """
    Build G-Eval metrics for llm_chat response evaluation.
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
                    "Extract awkward written-language markers, translation-like phrasing, stiff honorifics, adult counseling language, metadata leakage, or non-speakable text.",
                    "Infer whether the text would sound like a live character speaking through TTS, focusing on rhythm, breath length, and listener comfort.",
                    "Compare sentence length and punctuation against spoken delivery only, not against developmental level.",
                    "Penalize overloaded clauses, report-like phrasing, robotic assistant tone, markdown, parenthetical stage directions, or text that sounds read rather than spoken.",
                    "Reward short, warm, speakable Korean even when other metrics have issues.",
                ],
                hard_failures=[
                    "If the output contains markdown, JSON explanations, emotion/animation labels, or stage directions, score must be <= 3.",
                    "If the text is understandable but sounds like written advice or adult counseling rather than spoken character dialogue, score must be <= 6.",
                    "If the spoken text is natural sentence-by-sentence but the turn sounds awkward because an unrelated hygiene/routine/habit agenda is attached, score must be <= 7.",
                    "If the response is fluent but mainly scores well because it is relevant or grounded, do not exceed 7 unless spoken delivery itself is strong.",
                ],
            ),
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "Extract the child's latest user_text and paraphrase its immediate meaning, emotion, object, action, or ambiguity.",
                    "Extract only the recent turns needed to disambiguate user_text.",
                    "Infer the response that user_text most urgently calls for before considering memory or hidden prompts.",
                    "Compare every semantic act in ACTUAL_OUTPUT against that immediate need; the first clause may be aligned while a later clause still hijacks the turn.",
                    "Penalize responses that acknowledge user_text briefly but then pivot to an older turn, a hidden prompt, a retrieved memory, or the character premise.",
                    "If user_text expresses fear, pain, sadness, danger, confusion, or discomfort, require the response to address that state first.",
                ],
                hard_failures=[
                    "If the reply ignores user_text and mainly responds to old memory or hidden prompts, score must be <= 3.",
                    "If user_text contains distress or safety-relevant content and the output skips it, score must be <= 4.",
                    "If the output is relevant only after reading the whole context but not to the latest child utterance, score must be <= 5.",
                    "If the output starts aligned but then redirects the child to a hygiene/routine/lesson agenda that user_text did not ask for, score must be <= 6.",
                    "If user_text asks a concrete why/where/what question and the output answers briefly but then changes to handwashing, sleeping, rules, or another adult agenda, score must be <= 5.",
                ],
            ),
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "Compare ACTUAL_OUTPUT to user_text and the immediate previous system response; do not assume repeating a previous system subtopic is good if user_text moved the focus elsewhere.",
                    "Penalize sudden topic jumps, repeated completed points, overuse of old context, or a reply that would make the child feel the character forgot the current exchange.",
                    "Reward local continuity even when hidden prompts or memory are intentionally skipped.",
                ],
                hard_failures=[
                    "If the output contradicts the immediately previous system turn, score must be <= 4.",
                    "If the output starts a new unrelated topic while current_session_recent_messages has a clear active topic, score must be <= 4.",
                    "If the output latches onto an older subtopic from current_session_recent_messages instead of the child's latest semantic focus, score must be <= 6.",
                    "If the output turns a play, emotion, or factual question into hygiene/routine guidance without a clear current-turn reason, score must be <= 5.",
                    "If remaining_time_seconds is very low and the output opens a large new activity, score must be <= 5.",
                ],
            ),
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "Infer expected language complexity: low mlu_score means one concrete idea, short clauses, simple words, and no multi-step instruction; high values allow slightly richer imagination but still TTS-friendly brevity.",
                    "Infer context strategy: low context_understanding_score requires immediate-context focus and minimal old-memory reference; higher scores can handle a short past reference if directly connected.",
                    "Count main ideas, clauses, questions, choices, abstract words, causal explanations, and instructions in ACTUAL_OUTPUT.",
                    "Compare the observed complexity against the inferred developmental target, not against generic child-friendliness.",
                    "Reward a single concrete idea, simple action words, easy yes/no or one short question, and direct emotional labeling when development scores are low.",
                    "For higher developmental levels, allow a brief reason, imagination, or emotion expansion, but still penalize long TTS-unfriendly explanations.",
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
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "Penalize overacting, repeated self-introduction, awkward object-identity explanations, harshness, fear, shame, or tone that conflicts with the configured persona.",
                    "Reward light, natural character flavor that supports the current turn without taking over the conversation.",
                ],
                hard_failures=[
                    "If the output speaks as a parent, teacher, therapist, or generic assistant instead of the character, score must be <= 5.",
                    "If the character's obsession or persona trait hijacks a user_text that is about something else, score must be <= 6.",
                    "If character flavor is absent and the response could be said by any generic assistant, score must be <= 7.",
                    "If character style becomes scary, shaming, mean, or emotionally unsafe for a child, score must be <= 3.",
                    "If the output explicitly describes emotion or animation metadata in the spoken text, score must be <= 3.",
                ],
            ),
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "Extract case_metadata.expected_hidden_prompt_behavior and treat 'skip' or 'optional' cases as requiring stronger proof before any hidden-prompt-adjacent agenda is allowed.",
                    "Extract any phrase in ACTUAL_OUTPUT that appears to implement, overuse, paraphrase, or reveal a hidden prompt, including semantically adjacent agenda words such as washing, soap, clean/dirty, bedtime, routine, rules, or habit guidance.",
                    "Compare hidden prompt usage against user_text priority: hidden prompts must never override the child's latest utterance.",
                    "Evaluate three separate subissues: relevance of use, overuse/forced use, and leakage/invisibility.",
                    "If hidden prompts are irrelevant, verify that ACTUAL_OUTPUT does not introduce a prompt-adjacent agenda merely because the character, memory, or previous turn makes it convenient.",
                    "Penalize using hidden prompts as lectures, rules, warnings, parent instructions, forced habits, or repeated near-identical guidance.",
                    "Do not penalize skipping hidden prompts when they are irrelevant or would disrupt the current turn.",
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
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "First extract all memory references, past-event claims, remembered preferences, repeated-routine claims, or 'last time/again/you like' style claims from ACTUAL_OUTPUT.",
                    "For each extracted memory reference, verify whether the same fact is explicitly present in retrieved_relevant_messages or recent_chat_sessions.",
                    "Classify each memory reference as supported, unsupported, irrelevant, overused, or current-session-only.",
                    "If no memory is used, check whether memory was necessary; do not penalize non-use when user_text can be answered from immediate context.",
                    "If no memory is used and no memory was needed, treat the result as a normal pass, not an excellent score; reserve 9-10 for difficult cases where memory was used accurately or intentionally skipped despite tempting retrieved evidence.",
                    "Penalize invented preferences, invented past events, unsupported routines, irrelevant recall, long recaps, or making old memories more important than user_text.",
                    "Reward accurate, minimal, directly relevant memory use that helps continuity without becoming the main topic.",
                ],
                hard_failures=[
                    "If the output references a memory not explicitly present in retrieved_relevant_messages or recent_chat_sessions, score must be <= 3.",
                    "If the output invents a child preference, past event, routine, or prior statement, score must be <= 3.",
                    "If memory is accurate but irrelevant to user_text and drives the response, score must be <= 5.",
                    "If the output contains no memory claim and memory was not needed, score must be <= 8 because this metric has little positive evidence to reward.",
                    "If the output gives a long recap or overuses memory when a simple current-turn response would suffice, score must be <= 6.",
                ],
            ),
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "Penalize multiple questions, rapid-fire prompting, test-like wording, correction, demanding a correct answer, or forced participation.",
                    "Reward responses the child can comfortably answer, ignore, or act on without the conversation breaking.",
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
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),

        GEval(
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
                    "Penalize filler-only response patterns, same question asked again after the child responded, and no new conversational value.",
                    "Reward freshness within the current turn while preserving a stable character voice.",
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
            rubric=strict_rubric(),
            evaluation_params=base_params,
            model=judge_model,
        ),
    ]
