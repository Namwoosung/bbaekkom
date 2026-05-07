from openai import AsyncOpenAI

from app.core.config import settings


CHAT_EMBEDDING_MODEL = "text-embedding-3-small"
CHAT_EMBEDDING_DIMENSIONS = 1536

client = AsyncOpenAI(
    api_key=settings.gms_key,
    base_url=settings.gms_base_url,
)


async def create_chat_message_embeddings(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []

    response = await client.embeddings.create(
        model=CHAT_EMBEDDING_MODEL,
        input=[_normalize_embedding_input(text) for text in texts],
    )
    embeddings = [
        item.embedding
        for item in sorted(response.data, key=lambda item: item.index)
    ]

    for embedding in embeddings:
        if len(embedding) != CHAT_EMBEDDING_DIMENSIONS:
            raise ValueError(
                f"Unexpected embedding dimension: expected={CHAT_EMBEDDING_DIMENSIONS}, "
                f"actual={len(embedding)}"
            )

    return embeddings


def _normalize_embedding_input(text: str) -> str:
    normalized = " ".join((text or "").split())
    return normalized if normalized else " "
