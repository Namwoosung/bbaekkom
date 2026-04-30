import asyncio

from deepeval.models.base_model import DeepEvalBaseLLM
from openai import AsyncOpenAI

from app.core.config import settings


GMS_JUDGE_MODEL = "gpt-5.2"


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
            "messages": [{"role": "user", "content": prompt}],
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
            messages=[{"role": "user", "content": prompt}],
            max_completion_tokens=1000,
            logprobs=True,
            top_logprobs=min(top_logprobs, 5),  # gpt-5.x: max top_logprobs is 5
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


