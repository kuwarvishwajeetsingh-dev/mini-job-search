"""A tiny hand-written smoke evaluation for semantic retrieval."""
import sqlite3
from pathlib import Path

import numpy as np
from fastembed import TextEmbedding

DB_PATH = Path(__file__).with_name("jobs.db")
MODEL = "BAAI/bge-small-en-v1.5"
CASES: list[tuple[str, str]] = [
    ("python backend remote", "Backend"), ("react frontend interface", "Frontend"),
    ("full stack web application", "Full Stack"), ("analytics SQL data pipeline", "Data"),
    ("machine learning model training", "Machine Learning"), ("LLM generative AI retrieval", "LLM"),
    ("cloud infrastructure Kubernetes", "DevOps"), ("android mobile application", "Mobile"),
    ("quality assurance automated tests", "QA"), ("ios swift mobile engineer", "iOS"),
]

 
def main() -> None:
    """Score each query as a hit when a matching title appears in the top five."""
    with sqlite3.connect(DB_PATH) as db:
        rows = db.execute("SELECT title, description, skills, embedding FROM jobs").fetchall()
    vectors = np.vstack([np.frombuffer(row[3], dtype=np.float32) for row in rows])
    vectors /= np.maximum(np.linalg.norm(vectors, axis=1, keepdims=True), 1e-12)
    model = TextEmbedding(model_name=MODEL)
    hits = 0
    print(f"{'Query':38} {'Expected title':18} Hit")
    print("-" * 61)
    for query, expected in CASES:
        vector = next(model.embed([query])).astype(np.float32)
        vector /= max(float(np.linalg.norm(vector)), 1e-12)
        top = np.argsort(-(vectors @ vector))[:5]
        hit = any(expected.casefold() in rows[int(i)][0].casefold() for i in top)
        hits += int(hit)
        print(f"{query:38} {expected:18} {'yes' if hit else 'no'}")
    print(f"Hit rate at 5: {hits}/{len(CASES)} ({hits / len(CASES):.0%})")


if __name__ == "__main__":
    main()
