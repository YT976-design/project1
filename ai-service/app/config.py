"""Runtime configuration, read from environment variables."""

import os
from dataclasses import dataclass, field
from pathlib import Path


def _bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    # Claude model used to write grounded answers.
    model: str = field(default_factory=lambda: os.getenv("AI_MODEL", "claude-opus-5-5"))
    effort: str = field(default_factory=lambda: os.getenv("AI_EFFORT", "low"))
    # Claude is used ONLY with an API key passed explicitly in ANTHROPIC_API_KEY.
    # No key (the default) = extractive mode: answers quote the reference passages, no external calls.
    api_key: str | None = field(default_factory=lambda: (os.getenv("ANTHROPIC_API_KEY") or "").strip() or None)
    # Force the extractive (no-LLM) mode even when a key is set, e.g. for tests or offline demos.
    force_offline: bool = field(default_factory=lambda: _bool("AI_OFFLINE"))

    @property
    def offline(self) -> bool:
        return self.force_offline or not self.api_key

    # Shared secret expected in X-Internal-Key (set the same value in Laravel's AI_SERVICE_KEY).
    internal_key: str | None = field(default_factory=lambda: os.getenv("AI_SERVICE_KEY") or None)

    qdrant_url: str | None = field(default_factory=lambda: os.getenv("QDRANT_URL") or None)
    qdrant_collection: str = field(default_factory=lambda: os.getenv("QDRANT_COLLECTION", "mednexus_guidelines"))
    embedding_model: str = field(
        default_factory=lambda: os.getenv(
            "EMBEDDING_MODEL", "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
        )
    )
    top_k: int = field(default_factory=lambda: int(os.getenv("AI_TOP_K", "4")))
    corpus_dir: Path = field(
        default_factory=lambda: Path(os.getenv("CORPUS_DIR", str(Path(__file__).parent / "corpus")))
    )


settings = Settings()
