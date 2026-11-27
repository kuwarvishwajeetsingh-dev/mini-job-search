"""Build the local SQLite job catalog and its vectors."""
import json
import logging
import sqlite3
from pathlib import Path

from fastembed import TextEmbedding

DB_PATH = Path(__file__).with_name("jobs.db")
JOBS_PATH = Path(__file__).with_name("jobs.json")
MODEL = "BAAI/bge-small-en-v1.5"
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")


def main() -> None:
    """Rebuild the table so repeated ingestion never duplicates rows."""
    jobs = json.loads(JOBS_PATH.read_text(encoding="utf-8"))
    model = TextEmbedding(model_name=MODEL)
    texts = [f"{j['title']}. {j['description']}. Skills: {j['skills']}" for j in jobs]
    vectors = model.embed(texts)
    with sqlite3.connect(DB_PATH) as db:
        db.execute("DROP TABLE IF EXISTS jobs")
        db.execute("""CREATE TABLE jobs (
            id INTEGER PRIMARY KEY, title TEXT, company TEXT, location TEXT,
            description TEXT, skills TEXT, embedding BLOB)""")
        rows = [(i, j["title"], j["company"], j["location"], j["description"],
                 j["skills"], vector.astype("float32").tobytes())
                for i, (j, vector) in enumerate(zip(jobs, vectors), start=1)]
        db.executemany("INSERT INTO jobs VALUES (?, ?, ?, ?, ?, ?, ?)", rows)
    logging.info("Stored %d job listings in %s", len(jobs), DB_PATH)


if __name__ == "__main__":
    main()
