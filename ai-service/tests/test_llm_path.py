import asyncio
from types import SimpleNamespace

from app.assistant import MedicalAssistant
from app.config import Settings
from app.knowledge import KnowledgeBase


class FakeMessages:
    def __init__(self, response):
        self.response = response
        self.calls = []

    async def create(self, **kwargs):
        self.calls.append(kwargs)
        return self.response


def make_assistant(response):
    settings = Settings(api_key="test-key-not-real", force_offline=False, qdrant_url=None)
    assistant = MedicalAssistant(settings, KnowledgeBase(settings))
    fake = FakeMessages(response)
    assistant._client = SimpleNamespace(beta=SimpleNamespace(messages=fake))
    return assistant, fake


def test_grounded_answer_from_claude():
    response = SimpleNamespace(
        stop_reason="end_turn",
        stop_details=None,
        content=[
            SimpleNamespace(type="thinking", thinking=""),
            SimpleNamespace(type="text", text="Use a thiazide [1]."),
        ],
    )
    assistant, fake = make_assistant(response)
    history = [{"role": "assistant", "content": "Hello Dr."}, {"role": "user", "content": "Hi"}]

    result = asyncio.run(assistant.ask("Treatment options for hypertension?", history, "doctor", "en"))

    assert result["mode"] == "llm"
    assert result["answer"] == "Use a thiazide [1]."
    call = fake.calls[0]
    assert call["model"] == "claude-opus-5-5"
    assert call["fallbacks"] == "default"
    assert call["messages"][0]["role"] == "user"  # leading assistant turn dropped
    assert "Reference passages" in call["messages"][-1]["content"]
    assert "Hypertension" in call["messages"][-1]["content"]


def test_refusal_falls_back_to_extractive_answer():
    response = SimpleNamespace(stop_reason="refusal", stop_details=SimpleNamespace(category=None), content=[])
    assistant, _ = make_assistant(response)

    result = asyncio.run(assistant.ask("hypertension", [], "doctor", "en"))

    assert result["mode"] == "extractive"
    assert result["sources"]


def test_no_api_key_means_no_llm_calls():
    settings = Settings(api_key=None, force_offline=False, qdrant_url=None)
    assert settings.offline
    assistant = MedicalAssistant(settings, KnowledgeBase(settings))
    result = asyncio.run(assistant.ask("hypertension", [], "doctor", "en"))
    assert result["mode"] == "extractive"
    assert assistant._client is None  # the Anthropic client was never even created
