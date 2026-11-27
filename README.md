[Live demo](https://mini-job-search.onrender.com/docs)

Note: it runs on a free Render instance, so the first request after a quiet period can take up to a minute to wake up.

# Mini Job Search

A small semantic job search API using local embeddings, SQLite, and optional Gemini explanations.


## How it works


```text
jobs.json -> embed title + description + skills -> SQLite (float32 vectors)
                                                     |
query -> embed -> cosine similarity -> top jobs -> optional Gemini explanation
```

Ingestion rebuilds `jobs.db` each time. The API loads and normalizes all vectors once at startup, then uses NumPy for cosine similarity.

## Run locally

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python ingest.py
uvicorn main:app --reload
```

The first ingestion downloads the embedding model. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to enable explanations; export it in your shell because the app does not load `.env` automatically.

## Docker

```bash
docker build -t mini-job-search .
docker run --rm -p 8000:8000 -e GEMINI_API_KEY mini-job-search
```

Docker downloads the model and creates the database during the image build. `PORT` selects the server port.

## Example requests

```bash
curl "http://localhost:8000/search?q=python%20backend%20remote&k=2"
curl "http://localhost:8000/recommend?q=python%20backend&k=2"
```

Sample `/search` response:

```json
[
  {"title":"Backend Engineer","company":"Lattice Harbor","location":"Bengaluru","skills":"Python, FastAPI, PostgreSQL","score":0.661},
  {"title":"Backend Engineer","company":"Northstar Systems","location":"Gurugram","skills":"Python, FastAPI, PostgreSQL","score":0.659}
]
```

When Gemini is unavailable, `/recommend` returns `llm_used: false` and one null reason per search result. With Gemini configured it returns validated reasons and match percentages.

## Evaluation results

Real result placeholder: run `python evals.py` to print the hit rate for ten hand-written queries.

## Limitations and what I'd improve

- Brute-force comparison works for a small catalog; for scale, use a vector index such as pgvector or FAISS.
- The listings are synthetic, so results do not represent a live job market.
- Add reranking and a larger, judged evaluation set.
- Add authentication and rate limiting before exposing the API publicly.
- The evaluation set is small and self-written. Next step: harder queries and a ranking metric such as MRR or nDCG.

All job listings and company names in this project are synthetic and fictional.

## Deploy to Render

Create a **Docker web service** from this repository, then set `GEMINI_API_KEY` in the service environment to enable explanations. Render supplies `PORT`, which the container uses.

## Evaluation results

Run `python evals.py` to reproduce.

Hit rate at 5: **10/10 (100%)** on 10 hand-written queries over 120 synthetic jobs.

This is an easy benchmark: the queries and listings were written by the same author, and the data is synthetic. It checks that a job with the expected title appears in the top 5, nothing more.
## About this project

Built as a learning project with AI-assisted coding (OpenAI Codex). I reviewed the code, ran the tests and evals, and I'm studying the internals (embeddings, cosine similarity, FastAPI).
