FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 \
    HF_HOME=/models FASTEMBED_CACHE_PATH=/models

WORKDIR /srv
COPY requirements.txt .
RUN pip install -r requirements.txt

# Pre-download the embedding model so the container starts offline-ready.
ARG EMBEDDING_MODEL=sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2
RUN python -c "from fastembed import TextEmbedding; TextEmbedding(model_name='${EMBEDDING_MODEL}')" || true

COPY app ./app
RUN useradd --create-home appuser && chown -R appuser /srv /models
USER appuser

EXPOSE 8001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
