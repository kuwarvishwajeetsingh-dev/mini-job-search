import { useEffect, useRef, useState } from "react";
import TopBar from "./components/TopBar.jsx";
import Hero from "./components/Hero.jsx";
import SearchBar from "./components/SearchBar.jsx";
import ExampleChips from "./components/ExampleChips.jsx";
import JobCard from "./components/JobCard.jsx";
import SkeletonCard from "./components/SkeletonCard.jsx";
import Shortlist from "./components/Shortlist.jsx";
import HowItWorks from "./components/HowItWorks.jsx";
import Footer from "./components/Footer.jsx";
import { searchJobs, recommendJobs } from "./api.js";
import { useLocalStorage, useTheme } from "./hooks.js";

const keyOf = (job) => `${job.title}|${job.company}|${job.location}`;

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const [values, setValues] = useState({
    q: "",
    location: "",
    skill: "",
    k: 5,
    useAI: false,
  });
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [llmUsed, setLlmUsed] = useState(null);
  const [elapsed, setElapsed] = useState(null);
  const [lastQuery, setLastQuery] = useState("");
  const [lastSkill, setLastSkill] = useState("");
  const [saved, setSaved] = useLocalStorage("mjs-saved", []);
  const [savedOpen, setSavedOpen] = useState(false);
  const inputRef = useRef(null);

  // Press "/" anywhere to jump to the search box.
  useEffect(() => {
    const onKey = (event) => {
      const tag = document.activeElement?.tagName;
      if (event.key === "/" && tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // If a request takes more than a few seconds, the free server is probably waking up.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return undefined;
    }
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [loading]);

  async function runSearch(next = values) {
    if (!next.q.trim()) return;
    setLoading(true);
    setError("");
    setLlmUsed(null);
    const started = performance.now();
    try {
      if (next.useAI) {
        const data = await recommendJobs({ q: next.q, k: next.k });
        setJobs(data.results);
        setLlmUsed(data.llm_used);
        setLastSkill("");
      } else {
        setJobs(await searchJobs(next));
        setLastSkill(next.skill);
      }
      setLastQuery(next.q);
      setSearched(true);
    } catch (err) {
      setJobs([]);
      setError(err.message || "Could not reach the server.");
    } finally {
      setElapsed((performance.now() - started) / 1000);
      setLoading(false);
    }
  }

  function pickExample(text) {
    const next = { ...values, q: text };
    setValues(next);
    runSearch(next);
  }

  function toggleSave(job) {
    const id = keyOf(job);
    setSaved((list) =>
      list.some((item) => keyOf(item) === id)
        ? list.filter((item) => keyOf(item) !== id)
        : [
            ...list,
            {
              title: job.title,
              company: job.company,
              location: job.location,
              skills: job.skills,
              score: job.score,
            },
          ]
    );
  }

  const isSaved = (job) => saved.some((item) => keyOf(item) === keyOf(job));
  const skeletonCount = Math.min(5, Number(values.k) || 5);

  return (
    <>
      <div className="page">
        <TopBar
          theme={theme}
          onToggleTheme={toggleTheme}
          savedCount={saved.length}
          savedOpen={savedOpen}
          onToggleSaved={() => setSavedOpen((v) => !v)}
        />

        <Hero />

        <SearchBar
          values={values}
          onChange={setValues}
          onSubmit={() => runSearch()}
          loading={loading}
          inputRef={inputRef}
        />
        <ExampleChips onPick={pickExample} disabled={loading} />

        {savedOpen && (
          <Shortlist
            items={saved}
            onRemove={(job) => toggleSave(job)}
            onClear={() => setSaved([])}
          />
        )}

        <section aria-live="polite" className="status">
          {loading && slow && (
            <p className="notice">
              The server is waking up (free hosting sleeps when idle). The first search can
              take up to a minute.
            </p>
          )}
          {error && <p className="notice error">{error}</p>}
          {llmUsed === false && (
            <p className="notice">
              AI explanations were unavailable, so these are plain search results.
            </p>
          )}
          {!loading && !error && searched && jobs.length === 0 && (
            <p className="notice">No jobs matched. Try fewer filters or different words.</p>
          )}
          {!loading && !error && searched && jobs.length > 0 && elapsed !== null && (
            <p className="summary">
              {jobs.length} {jobs.length === 1 ? "match" : "matches"} for &ldquo;{lastQuery}&rdquo; · {elapsed.toFixed(2)}s
            </p>
          )}
        </section>

        <ul className="results">
          {loading
            ? Array.from({ length: skeletonCount }).map((_, i) => <SkeletonCard key={i} />)
            : jobs.map((job, index) => (
                <JobCard
                  key={`${keyOf(job)}-${index}`}
                  job={job}
                  rank={index + 1}
                  index={index}
                  skillFilter={lastSkill}
                  saved={isSaved(job)}
                  onToggleSave={toggleSave}
                />
              ))}
        </ul>

        {!searched && !loading && !error && (
          <p className="empty">
            Pick an example above, or type your own query and press Enter.
          </p>
        )}

        <HowItWorks />
        <Footer />
      </div>
    </>
  );
}
