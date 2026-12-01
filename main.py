"""Semantic job search API backed by a small local vector catalog."""
import json
import logging
import os
import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastembed import TextEmbedding
from google import genai
from pydantic import BaseModel, Field, ValidationError

DB_PATH = Path(__file__).with_name("jobs.db")
MODEL = "BAAI/bge-small-en-v1.5"
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")


class JobResult(BaseModel):
    """Fields shown to a search caller."""
    title: str
    company: str
    location: str
    skills: str
    score: float


class Recommendation(BaseModel):
    """Strict shape requested from the optional language model."""
    title: str
    reason: str
    match_percent: int = Field(ge=0, le=100)


class RecommendationResponse(BaseModel):
    results: list[dict[str, object]]
    llm_used: bool


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Load and normalize vectors once when the API starts."""
    if not DB_PATH.exists():
        raise RuntimeError("jobs.db is missing; run python ingest.py first")
    with sqlite3.connect(DB_PATH) as db:
        rows = db.execute("SELECT id, title, company, location, description, skills, embedding FROM jobs").fetchall()
    app.state.rows = rows
    app.state.vectors = np.vstack([np.frombuffer(row[6], dtype=np.float32) for row in rows])
    norms = np.linalg.norm(app.state.vectors, axis=1, keepdims=True)
    app.state.vectors /= np.maximum(norms, 1e-12)
    app.state.model = TextEmbedding(model_name=MODEL)
    yield


app = FastAPI(title="Mini Job Search", lifespan=lifespan)

from fastapi.middleware.cors import CORSMiddleware
cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["GET"],
    allow_headers=["*"],
)

@app.get("/health")
def health() -> dict[str, str]:
    """Simple readiness endpoint."""
    return {"status": "ok"}


def find_jobs(q: str, k: int, location: str | None = None) -> list[JobResult]:
    """Rank cached vectors, then apply the optional location filter."""
    if not q.strip():
        raise HTTPException(status_code=422, detail="q must not be empty")
    query = next(app.state.model.embed([q])).astype(np.float32)
    query /= max(float(np.linalg.norm(query)), 1e-12)
    scores = app.state.vectors @ query
    order = np.argsort(-scores)
    results: list[JobResult] = []
    for index in order:
        row = app.state.rows[int(index)]
        if location and location.casefold() not in row[3].casefold():
            continue
        results.append(JobResult(title=row[1], company=row[2], location=row[3],
                                 skills=row[5], score=round(float(scores[index]), 3)))
        if len(results) == k:
            break
    return results


@app.get("/search", response_model=list[JobResult])
def search(q: str = Query(...), k: int = Query(5, ge=1, le=20),
           location: str | None = None) -> list[JobResult]:
    """Return the closest matching job listings."""
    return find_jobs(q, k, location)


def explain_with_gemini(q: str, jobs: list[JobResult]) -> list[Recommendation] | None:
    """Ask Gemini for JSON and reject any response outside the expected schema."""
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        return None
    try:
        client = genai.Client(api_key=key)
        prompt = ("Return only a JSON array, one object per job, with title, reason, "
                  "and integer match_percent from 0 to 100. Explain fit to this query: "
                  f"{q!r}. Jobs: {json.dumps([j.model_dump() for j in jobs])}")
        response = client.models.generate_content(model="gemini-3.5-flash-lite", contents=prompt,
                                                   config={"response_mime_type": "application/json"})
        parsed = json.loads(response.text or "")
        explanations = [Recommendation.model_validate(item) for item in parsed]
        if len(explanations) != len(jobs):
            return None
        return explanations
    except (ValueError, ValidationError, TypeError) as error:
        logging.warning("Gemini response was invalid: %s", error)
    except Exception as error:
        logging.warning("Gemini request failed: %s", error)
    return None


@app.get("/recommend", response_model=RecommendationResponse)
def recommend(q: str = Query(...), k: int = Query(5, ge=1, le=20)) -> RecommendationResponse:
    """Return search results plus optional validated explanations."""
    jobs = find_jobs(q, k)
    explanations = explain_with_gemini(q, jobs)
    results: list[dict[str, object]] = []
    for index, job in enumerate(jobs):
        item = job.model_dump()
        item["reason"] = explanations[index].reason if explanations else None
        item["match_percent"] = explanations[index].match_percent if explanations else None
        results.append(item)
    return RecommendationResponse(results=results, llm_used=bool(explanations))
