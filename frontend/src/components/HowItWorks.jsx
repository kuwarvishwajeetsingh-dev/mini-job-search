export default function HowItWorks() {
  return (
    <details className="how">
      <summary>How does this work?</summary>
      <ol>
        <li>
          Each of the 120 listings was turned into 384 numbers (an <em>embedding</em>) by a
          small local model and stored in SQLite.
        </li>
        <li>Your query is turned into 384 numbers by the same model.</li>
        <li>
          Every listing is scored by <em>cosine similarity</em>: how close its direction is
          to your query's direction.
        </li>
        <li>The highest scores are returned, optionally filtered by location and skill.</li>
      </ol>
      <p className="note">
        The listings are synthetic and the similarity score is a ranking signal, not a
        percentage. The optional AI explanations come from a language model and can be
        wrong.
      </p>
    </details>
  );
}
