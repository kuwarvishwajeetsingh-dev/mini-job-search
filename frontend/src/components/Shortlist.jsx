export default function Shortlist({ items, onRemove, onClear }) {
  return (
    <section className="shortlist" aria-label="Shortlisted jobs">
      <div className="shortlist-head">
        <h2>Saved jobs</h2>
        {items.length > 0 && (
          <button type="button" className="link-btn" onClick={onClear}>
            Clear all
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="muted">No saved jobs yet. Save a result to add it here.</p>
      ) : (
        <ul>
          {items.map((job) => (
            <li key={`${job.title}|${job.company}|${job.location}`}>
              <span>
                <strong>{job.title}</strong> &middot; {job.company} &middot; {job.location}
              </span>
              <button type="button" className="link-btn" onClick={() => onRemove(job)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
