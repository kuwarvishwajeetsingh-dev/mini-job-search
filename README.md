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

## Frontend

The `frontend/` directory contains a React and Vite web app for searching the job catalog. It supports text queries, location and skill filters, selectable result counts, and optional AI explanations. Listings are synthetic.

Start the API using the local steps above, then open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend uses `VITE_API_URL` to find the API and defaults to `http://localhost:8000`. To change it, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` to the API base URL. `CORS_ORIGINS` controls which browser origins can call the API; it defaults to `http://localhost:5173` for local development. Set it on Render to your Vercel site URL (for example, `https://your-project.vercel.app`).

To deploy the frontend on Vercel, set the project root to `frontend`, use `npm run build` as the build command and `dist` as the output directory, then set `VITE_API_URL` to the deployed API base URL. `VITE_` variables are public, so do not put secrets such as `GEMINI_API_KEY` in them.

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

Run `python evals.py` to reproduce the smoke evaluation. It reports a hit rate at 5 of **10/10 (100%)** across ten hand-written queries and 120 synthetic jobs.

This is a small, easy benchmark: the queries and listings were written by the same author. A hit only means a listing with the expected title appears in the top five; it does not measure the quality of the full ranking.
## About this project

Built as a learning project with AI-assisted coding (OpenAI Codex). I reviewed the code, ran the tests and evals, and I'm studying the internals (embeddings, cosine similarity, FastAPI).
