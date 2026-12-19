"""Knowledge base: loads the guideline corpus, chunks it (LangChain splitter) and retrieves passages.

Primary store is Qdrant with local fastembed embeddings. If Qdrant or the embedding model is
unavailable, a lightweight keyword (BM25-style) retriever over the same chunks is used instead,
so the assistant keeps working in development and tests.
"""

from __future__ import annotations

import logging
import math
import re
import uuid
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from .config import Settings

log = logging.getLogger("mednexus.ai.knowledge")

_TOKEN = re.compile(r"[\w؀-ۿ]+", re.UNICODE)
_STOP = {
    "the",
    "and",
    "for",
    "with",
    "are",
    "what",
    "which",
    "how",
    "about",
    "from",
    "that",
    "this",
    "options",
    "latest",
    "guideline",
    "guidelines",
    "recommendations",
    "new",
    "les",
    "des",
    "pour",
    "avec",
    "est",
    "une",
    "dans",
    "quels",
    "quelles",
    "sont",
}


def _tokens(text: str) -> list[str]:
    return [t for t in _TOKEN.findall(text.lower()) if len(t) > 2 and t not in _STOP]


@dataclass
class Passage:
    text: str
    title: str
    source: str
    url: str | None
    score: float


def load_corpus(corpus_dir: Path) -> list[Document]:
    """Each markdown file starts with a front-matter block: title / source / url."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=900, chunk_overlap=120, separators=["\n## ", "\n\n", "\n", ". "]
    )
    docs: list[Document] = []
    for path in sorted(corpus_dir.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        meta: dict[str, str] = {"title": path.stem.replace("-", " ").title(), "source": "MedNexus", "url": ""}
        if raw.startswith("---"):
            header, _, raw = raw[3:].partition("---")
            for line in header.strip().splitlines():
                key, _, value = line.partition(":")
                meta[key.strip()] = value.strip()
        for i, chunk in enumerate(splitter.split_text(raw.strip())):
            docs.append(Document(page_content=chunk, metadata={**meta, "doc": path.stem, "chunk": i}))
    return docs


class KeywordIndex:
    """Small BM25 index used when the vector store is unavailable."""

    def __init__(self, docs: list[Document]):
        self.docs = docs
        self.tfs = [Counter(_tokens(d.page_content + " " + d.metadata.get("title", ""))) for d in docs]
        self.titles = [set(_tokens(d.metadata.get("title", ""))) for d in docs]
        self.lengths = [sum(tf.values()) for tf in self.tfs]
        self.avg = (sum(self.lengths) / len(self.lengths)) if self.lengths else 1
        df: Counter[str] = Counter()
        for tf in self.tfs:
            df.update(tf.keys())
        n = len(docs)
        self.idf = {t: math.log(1 + (n - f + 0.5) / (f + 0.5)) for t, f in df.items()}

    def search(self, query: str, k: int) -> list[tuple[Document, float]]:
        terms = _tokens(query)
        scored = []
        for doc, tf, title, length in zip(self.docs, self.tfs, self.titles, self.lengths, strict=True):
            score = 0.0
            for t in terms:
                # prefix match so "diabetic" finds "diabetes", "hypertensive" finds "hypertension"
                matches = [w for w in tf if w == t or (len(t) >= 5 and w.startswith(t[:5]))]
                f = sum(tf[w] for w in matches)
                if f:
                    idf = max(self.idf.get(w, 1.0) for w in matches)
                    score += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * length / self.avg))
                    # A query term in the document title is a strong topical signal.
                    if any(w in title for w in matches):
                        score += 2 * idf
            if score > 0:
                scored.append((doc, score))
        return sorted(scored, key=lambda x: x[1], reverse=True)[:k]


class KnowledgeBase:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.docs = load_corpus(settings.corpus_dir)
        self.keyword = KeywordIndex(self.docs)
        self.client = None
        self.embedder = None
        self.backend = "keyword"

    # -- vector store -----------------------------------------------------------------------------
    def connect(self) -> None:
        if not self.settings.qdrant_url:
            log.info("QDRANT_URL not set: using keyword retrieval")
            return
        try:
            from fastembed import TextEmbedding
            from qdrant_client import QdrantClient, models

            self.embedder = TextEmbedding(model_name=self.settings.embedding_model)
            self.client = QdrantClient(url=self.settings.qdrant_url, timeout=10)
            name = self.settings.qdrant_collection
            if not self.client.collection_exists(name):
                dim = len(next(iter(self.embedder.embed(["dimension probe"]))))
                self.client.create_collection(
                    name, vectors_config=models.VectorParams(size=dim, distance=models.Distance.COSINE)
                )
            if self.client.count(name).count == 0:
                self.ingest()
            self.backend = "qdrant"
            log.info("Connected to Qdrant collection %s", name)
        except Exception as exc:  # noqa: BLE001 - any failure falls back to keyword search
            log.warning("Vector store unavailable (%s): using keyword retrieval", exc)
            self.client = None
            self.backend = "keyword"

    def ingest(self) -> int:
        """(Re)index the corpus into Qdrant. Point ids are deterministic so re-ingesting upserts."""
        if not (self.client and self.embedder):
            return 0
        from qdrant_client import models

        texts = [d.page_content for d in self.docs]
        vectors = list(self.embedder.embed(texts))
        points = [
            models.PointStruct(
                id=str(uuid.uuid5(uuid.NAMESPACE_URL, f"{d.metadata['doc']}#{d.metadata['chunk']}")),
                vector=list(map(float, v)),
                payload={"text": d.page_content, **d.metadata},
            )
            for d, v in zip(self.docs, vectors, strict=True)
        ]
        self.client.upsert(self.settings.qdrant_collection, points=points, wait=True)
        log.info("Ingested %d chunks", len(points))
        return len(points)

    # -- retrieval --------------------------------------------------------------------------------
    def search(self, query: str, k: int | None = None) -> list[Passage]:
        k = k or self.settings.top_k
        if self.backend == "qdrant" and self.client and self.embedder:
            try:
                vector = list(map(float, next(iter(self.embedder.embed([query])))))
                hits = self.client.query_points(self.settings.qdrant_collection, query=vector, limit=k).points
                return [
                    Passage(
                        text=h.payload["text"],
                        title=h.payload.get("title", ""),
                        source=h.payload.get("source", ""),
                        url=h.payload.get("url") or None,
                        score=float(h.score),
                    )
                    for h in hits
                    if h.score >= 0.25
                ]
            except Exception as exc:  # noqa: BLE001
                log.warning("Qdrant query failed (%s): falling back to keyword retrieval", exc)

        return [
            Passage(
                text=d.page_content,
                title=d.metadata.get("title", ""),
                source=d.metadata.get("source", ""),
                url=d.metadata.get("url") or None,
                score=s,
            )
            for d, s in self.keyword.search(query, k)
        ]
