"""MedNexus AI service — FastAPI entry point."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

from .assistant import MedicalAssistant
from .config import settings
from .knowledge import KnowledgeBase

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

state: dict = {}


@asynccontextmanager
async def lifespan(_: FastAPI):
    kb = KnowledgeBase(settings)
    kb.connect()
    state["kb"] = kb
    state["assistant"] = MedicalAssistant(settings, kb)
    yield
    state.clear()


app = FastAPI(
    title="MedNexus AI Assistant",
    version="1.0.0",
    description="Retrieval-augmented medical assistant (LangGraph + Qdrant + Claude). Decision support only.",
    lifespan=lifespan,
)


def require_internal_key(x_internal_key: str | None = Header(default=None)) -> None:
    if settings.internal_key and x_internal_key != settings.internal_key:
        raise HTTPException(status_code=401, detail="Invalid internal key")


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    history: list[HistoryMessage] = Field(default_factory=list, max_length=20)
    role: str = "doctor"
    locale: Literal["en", "fr", "ar"] = "en"


class Source(BaseModel):
    title: str
    source: str
    url: str | None = None
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    mode: Literal["llm", "extractive"]
    sources: list[Source]
    disclaimer: str


@app.get("/health")
async def health() -> dict:
    kb: KnowledgeBase = state["kb"]
    return {
        "status": "ok",
        "retrieval": kb.backend,
        "chunks": len(kb.docs),
        "answers": "extractive (no ANTHROPIC_API_KEY set)" if settings.offline else f"claude ({settings.model})",
    }


@app.post("/chat", response_model=ChatResponse, dependencies=[Depends(require_internal_key)])
async def chat(body: ChatRequest) -> dict:
    assistant: MedicalAssistant = state["assistant"]
    return await assistant.ask(body.question, [m.model_dump() for m in body.history], body.role, body.locale)


@app.post("/ingest", dependencies=[Depends(require_internal_key)])
async def ingest() -> dict:
    kb: KnowledgeBase = state["kb"]
    if kb.backend != "qdrant":
        raise HTTPException(status_code=409, detail="Vector store is not connected")
    return {"ingested": kb.ingest()}
