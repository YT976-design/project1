import os

os.environ["AI_OFFLINE"] = "1"
os.environ.pop("QDRANT_URL", None)
os.environ["AI_SERVICE_KEY"] = "test-key"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.config import Settings  # noqa: E402
from app.knowledge import KnowledgeBase  # noqa: E402
from app.main import app  # noqa: E402

HEADERS = {"X-Internal-Key": "test-key"}


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_health_reports_keyword_fallback(client):
    body = client.get("/health").json()
    assert body["status"] == "ok"
    assert body["retrieval"] == "keyword"
    assert body["chunks"] > 10


def test_chat_requires_internal_key(client):
    assert client.post("/chat", json={"question": "hello"}).status_code == 401


@pytest.mark.parametrize(
    ("question", "expected_title"),
    [
        ("Treatment options for hypertension?", "Hypertension"),
        ("What are the symptoms of COVID-19?", "COVID-19"),
        ("Latest guidelines for diabetes?", "Type 2 diabetes"),
        ("How do I assess pneumonia severity with CRB-65?", "pneumonia"),
    ],
)
def test_quick_prompts_retrieve_the_right_guideline(client, question, expected_title):
    res = client.post("/chat", json={"question": question}, headers=HEADERS)
    assert res.status_code == 200
    body = res.json()
    assert body["mode"] == "extractive"
    assert body["sources"], "expected at least one source"
    assert expected_title.lower() in body["sources"][0]["title"].lower()
    assert body["answer"].startswith("From the MedNexus reference library")
    assert "[1]" in body["answer"]


def test_locale_and_disclaimer(client):
    body = client.post("/chat", json={"question": "hypertension", "locale": "fr"}, headers=HEADERS).json()
    assert body["disclaimer"].startswith("Aide à la décision")
    assert body["answer"].startswith("D'après")


def test_no_match_is_honest(client):
    body = client.post("/chat", json={"question": "zzzz qqqq"}, headers=HEADERS).json()
    assert body["sources"] == []
    assert "No reference passage" in body["answer"]


def test_validation(client):
    assert client.post("/chat", json={"question": ""}, headers=HEADERS).status_code == 422
    assert client.post("/chat", json={"question": "x", "locale": "de"}, headers=HEADERS).status_code == 422


def test_corpus_chunks_keep_metadata():
    kb = KnowledgeBase(Settings())
    assert all(d.metadata["title"] and d.metadata["source"] for d in kb.docs)
    assert {d.metadata["doc"] for d in kb.docs} >= {"hypertension", "covid-19", "emergency-triage"}
