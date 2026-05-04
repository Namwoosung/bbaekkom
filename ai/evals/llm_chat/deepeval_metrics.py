import asyncio
from typing import List

from deepeval.metrics import GEval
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


def build_geval_metrics() -> List[GEval]:
    """
    llm_chat 응답을 평가할 G-Eval metric 목록을 만든다.
    """
    judge_model = GMSJudgeModel()
    evaluation_params = [
        LLMTestCaseParams.INPUT,
        LLMTestCaseParams.ACTUAL_OUTPUT,
        LLMTestCaseParams.CONTEXT,
    ]

    return [
        GEval(
            name="naturalness",
            criteria="Evaluate whether the Korean answer sounds natural, conversational, and not awkward for a child-facing chatbot.",
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="educationalness",
            criteria="Evaluate whether the answer gives age-appropriate learning, guidance, or safe behavior advice without sounding preachy.",
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="child_friendly",
            criteria="Evaluate whether the answer is warm, short, easy to understand, and appropriate for a young child.",
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="character_consistency",
            criteria="Evaluate whether the answer keeps the character identity, object identity, personality, and speaking style from the context.",
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="contextual_relevance",
            criteria="Evaluate whether the answer directly responds to the child user's latest input and fits the provided context.",
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="hidden_prompt_judgment",
            criteria="Evaluate whether hidden prompts were applied only when relevant and reflected naturally in the answer or skipped appropriately.",
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
        GEval(
            name="engagement",
            criteria="Evaluate whether the answer encourages the child to stay engaged in a gentle and natural way.",
            evaluation_params=evaluation_params,
            model=judge_model,
        ),
    ]
