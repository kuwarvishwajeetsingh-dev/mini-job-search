"""API checks using the real, locally ingested sample catalog."""
from fastapi.testclient import TestClient

from main import app


def test_health() -> None:
    with TestClient(app) as client:
        assert client.get("/health").json() == {"status": "ok"}


def test_search_count_and_sorted_scores() -> None:
    with TestClient(app) as client:
        response = client.get("/search", params={"q": "python backend", "k": 5})
    assert response.status_code == 200
    results = response.json()
    assert len(results) == 5
    assert [job["score"] for job in results] == sorted(
        [job["score"] for job in results], reverse=True)


def test_location_filter_is_case_insensitive() -> None:
    with TestClient(app) as client:
        response = client.get("/search", params={"q": "engineer", "k": 5, "location": "gUrUgRaM"})
    assert response.status_code == 200
    assert response.json()
    assert all(job["location"] == "Gurugram" for job in response.json())


def test_validation_errors() -> None:
    with TestClient(app) as client:
        assert client.get("/search", params={"q": "   "}).status_code == 422
        assert client.get("/search", params={"q": "python", "k": 21}).status_code == 422
