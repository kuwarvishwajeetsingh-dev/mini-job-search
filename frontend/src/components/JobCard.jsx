export default function JobCard({ job, rank, index, skillFilter, saved, onToggleSave }) {
  const skills = job.skills ? job.skills.split(",").map((s) => s.trim()) : [];
  const wanted = (skillFilter || "").trim().toLowerCase();

  return (
    <li className={`job-card${rank === 1 ? " top" : ""}`} style={{ "--i": index }}>
      <div className="rank" aria-label={`Rank ${rank}`}>{String(rank).padStart(2, "0")}</div>
      <div className="job-body">
        <div className="job-head">
          <div>
            <h3>{job.title}</h3>
            <p className="meta">{job.company} <span aria-hidden="true">&middot;</span> {job.location}</p>
          </div>
          <span className="score" title="Cosine similarity is a ranking signal, not a percentage.">
            Score {Number(job.score).toFixed(2)}
          </span>
        </div>
        <div className="chips">
          {skills.map((skill) => (
            <span className={wanted && skill.toLowerCase().includes(wanted) ? "chip chip-hit" : "chip"} key={skill}>
              {skill}
            </span>
          ))}
        </div>
        {job.reason && (
          <p className="reason">
            {job.reason}
            {job.match_percent !== null && job.match_percent !== undefined && (
              <em> (AI estimate: {job.match_percent}%)</em>
            )}
          </p>
        )}
        <button type="button" className={`save${saved ? " on" : ""}`} onClick={() => onToggleSave(job)} aria-pressed={saved}>
          {saved ? "Saved" : "Save job"}
        </button>
      </div>
    </li>
  );
}
