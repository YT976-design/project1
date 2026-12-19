"""RAG pipeline orchestrated with LangGraph: retrieve -> generate.

`generate` asks Claude (official Anthropic SDK) to answer *only* from the retrieved passages and
cite them. Without API credentials (or with AI_OFFLINE=1) it degrades to an extractive answer
that quotes the most relevant passages, so the feature stays usable in development.
"""

from __future__ import annotations

import logging
from typing import Literal, TypedDict

import anthropic
from langgraph.graph import END, START, StateGraph

from .config import Settings
from .knowledge import KnowledgeBase, Passage

log = logging.getLogger("mednexus.ai.assistant")

DISCLAIMER = {
    "en": "Decision support only — it does not replace clinical judgement.",
    "fr": "Aide à la décision uniquement — ne remplace pas le jugement clinique.",
    "ar": "أداة مساعدة على القرار فقط — لا تحل محل التقدير السريري.",
}
LANGUAGE = {"en": "English", "fr": "French", "ar": "Arabic"}

SYSTEM_PROMPT = """You are the MedNexus medical assistant, used by doctors and hospital medical staff \
inside a clinical platform. You support their decisions; you do not replace their clinical judgement.

How to answer:
- Base every clinical statement on the numbered reference passages supplied with the question, and cite \
them inline like [1] or [2]. If the passages do not cover the question, say so plainly and give only \
general, well-established guidance, clearly marked as not coming from the MedNexus references.
- Be concise and practical: short paragraphs or bullet points a busy clinician can scan in under a minute.
- Flag red-flag findings that need urgent escalation when they are relevant.
- Drug doses, thresholds and targets must come from the passages; when they don't, tell the clinician \
to check the current local guideline or formulary.
- Answer in the language requested in the message."""


class AssistantState(TypedDict, total=False):
    question: str
    history: list[dict]
    role: str
    locale: str
    passages: list[Passage]
    answer: str
    mode: Literal["llm", "extractive"]


class MedicalAssistant:
    def __init__(self, settings: Settings, kb: KnowledgeBase):
        self.settings = settings
        self.kb = kb
        self._client: anthropic.AsyncAnthropic | None = None

        graph = StateGraph(AssistantState)
        graph.add_node("retrieve", self._retrieve)
        graph.add_node("generate", self._generate)
        graph.add_edge(START, "retrieve")
        graph.add_edge("retrieve", "generate")
        graph.add_edge("generate", END)
        self.graph = graph.compile()

    @property
    def client(self) -> anthropic.AsyncAnthropic:
        if self._client is None:
            # The key is passed explicitly so the SDK never falls back to credentials stored on the host.
            self._client = anthropic.AsyncAnthropic(api_key=self.settings.api_key, max_retries=2, timeout=60.0)
        return self._client

    async def ask(self, question: str, history: list[dict], role: str, locale: str) -> dict:
        state = await self.graph.ainvoke(
            {"question": question, "history": history, "role": role, "locale": locale if locale in LANGUAGE else "en"}
        )
        return {
            "answer": state["answer"],
            "mode": state["mode"],
            "sources": [
                {"title": p.title, "source": p.source, "url": p.url, "excerpt": p.text[:280]} for p in state["passages"]
            ],
            "disclaimer": DISCLAIMER[state["locale"]],
        }

    # -- graph nodes ------------------------------------------------------------------------------
    async def _retrieve(self, state: AssistantState) -> AssistantState:
        # Include the previous user turn so follow-ups ("and in children?") keep their context.
        previous = next((m["content"] for m in reversed(state.get("history", [])) if m.get("role") == "user"), "")
        return {"passages": self.kb.search(f"{previous} {state['question']}".strip())}

    async def _generate(self, state: AssistantState) -> AssistantState:
        if not self.settings.offline:
            try:
                answer = await self._ask_claude(state)
                if answer:
                    return {"answer": answer, "mode": "llm"}
            except anthropic.AuthenticationError:
                log.warning("Anthropic credentials rejected: using extractive answers")
            except anthropic.RateLimitError:
                log.warning("Anthropic rate limit reached: using extractive answer for this request")
            except anthropic.APIStatusError as exc:
                log.warning("Anthropic API error %s: using extractive answer", exc.status_code)
            except anthropic.APIConnectionError:
                log.warning("Anthropic API unreachable: using extractive answer")
            except anthropic.AnthropicError as exc:  # e.g. no credentials configured at all
                log.warning("Anthropic client unavailable (%s): using extractive answer", exc)
        return {"answer": self._extractive(state), "mode": "extractive"}

    # -- helpers ----------------------------------------------------------------------------------
    async def _ask_claude(self, state: AssistantState) -> str | None:
        passages = state["passages"]
        context = (
            "\n\n".join(f"[{i}] {p.title} ({p.source})\n{p.text}" for i, p in enumerate(passages, start=1))
            or "(no matching reference passages)"
        )
        user_turn = (
            f"Reference passages:\n{context}\n\n"
            f"Asked by: {state.get('role', 'doctor')}. Answer in {LANGUAGE[state['locale']]}.\n\n"
            f"Question: {state['question']}"
        )
        messages = [
            {"role": m["role"], "content": m["content"]}
            for m in state.get("history", [])[-8:]
            if m.get("role") in {"user", "assistant"} and m.get("content")
        ]
        # The API requires the conversation to start with a user turn.
        while messages and messages[0]["role"] != "user":
            messages.pop(0)
        messages.append({"role": "user", "content": user_turn})

        response = await self.client.beta.messages.create(
            model=self.settings.model,
            max_tokens=16000,
            system=SYSTEM_PROMPT,
            messages=messages,
            output_config={"effort": self.settings.effort},
            # If a safety classifier declines, the API retries on a suitable fallback model.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
        if response.stop_reason == "refusal":
            log.info("Request declined (category=%s)", getattr(response.stop_details, "category", None))
            return None
        return "".join(block.text for block in response.content if block.type == "text").strip() or None

    def _extractive(self, state: AssistantState) -> str:
        passages = state["passages"]
        intro = {
            "en": (
                "From the MedNexus reference library:",
                "No reference passage matches this question. Try rephrasing, or consult the current local guideline.",
            ),
            "fr": (
                "D'après la bibliothèque de références MedNexus :",
                "Aucun passage de référence ne correspond. "
                "Reformulez la question ou consultez le protocole local en vigueur.",
            ),
            "ar": (
                "من مكتبة مراجع MedNexus:",
                "لا يوجد مقطع مرجعي مطابق لهذا السؤال. أعد صياغة السؤال أو راجع البروتوكول المحلي المعتمد.",
            ),
        }[state["locale"]]
        if not passages:
            return intro[1]
        lines = [intro[0]]
        for i, p in enumerate(passages[:3], start=1):
            excerpt = " ".join(p.text.split())
            if len(excerpt) > 420:
                excerpt = excerpt[:420].rsplit(" ", 1)[0] + "…"
            lines.append(f"[{i}] {p.title}: {excerpt}")
        return "\n\n".join(lines)
