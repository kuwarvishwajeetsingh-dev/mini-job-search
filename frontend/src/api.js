// All backend calls live here, so the rest of the app never builds URLs by hand.
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function getJson(path, params) {
  const url = new URL(API_URL + path);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      url.searchParams.set(key, value);
    }
  });
  const response = await fetch(url);
  if (!response.ok) {
    let detail = "";
    try {
      detail = JSON.stringify((await response.json()).detail);
    } catch {
      // body was not JSON, ignore
    }
    throw new Error(`Server error ${response.status} ${detail}`);
  }
  return response.json();
}

// GET /search -> list of jobs
export function searchJobs({ q, k, location, skill }) {
  return getJson("/search", { q, k, location, skill });
}

// GET /recommend -> { results: [...], llm_used: bool }
export function recommendJobs({ q, k }) {
  return getJson("/recommend", { q, k });
}
