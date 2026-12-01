export default function SkeletonCard() {
  return (
    <li className="job-card skeleton" aria-hidden="true">
      <div className="rank" />
      <div className="job-body">
        <div className="bar w60" />
        <div className="bar w40" />
        <div className="bar w80" />
      </div>
    </li>
  );
}
