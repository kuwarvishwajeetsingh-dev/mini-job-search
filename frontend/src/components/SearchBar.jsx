import { useState } from "react";
export default function SearchBar({ values, onChange, onSubmit, loading, inputRef }) {
  const [open, setOpen] = useState(false);
  const set = (field) => (event) =>
    onChange({ ...values, [field]: event.target.value });

  const activeFilters =
    (values.location.trim() ? 1 : 0) + (values.skill.trim() ? 1 : 0) + (values.useAI ? 1 : 0);

  return (
    <form
      className="search-card"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="query-row">
        <input
          ref={inputRef}
          className="q"
          value={values.q}
          onChange={set("q")}
          placeholder="Job title, skills, or describe the work you want"
          aria-label="Search query"
        />
        <kbd className="hint" title="Press / to focus the search box">/</kbd>
        <button className="primary" type="submit" disabled={loading || !values.q.trim()}>
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      <button
        type="button"
        className="link-btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? "Hide" : "Refine search"}
        {activeFilters > 0 && <span className="count">{activeFilters}</span>}
      </button>

      {open && (
        <div className="filters">
          <input
            value={values.location}
            onChange={set("location")}
            placeholder="Location (optional)"
            aria-label="Location filter"
          />
          <input
            value={values.skill}
            onChange={set("skill")}
            placeholder="Skill (optional)"
            aria-label="Skill filter"
          />
          <select value={values.k} onChange={set("k")} aria-label="Number of results">
            {[3, 5, 10, 20].map((n) => (
              <option key={n} value={n}>
                {n} results
              </option>
            ))}
          </select>
          <label className="ai-toggle">
            <input
              type="checkbox"
              checked={values.useAI}
              onChange={(event) => onChange({ ...values, useAI: event.target.checked })}
            />
            Include AI match explanations (slower; location and skill filters are not applied)
          </label>
        </div>
      )}
    </form>
  );
}
