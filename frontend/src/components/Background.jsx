// Decorative animated gradient blobs. Pure CSS, hidden from screen readers.
export default function Background() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="blob b1" />
      <span className="blob b2" />
      <span className="blob b3" />
      <span className="grid-fade" />
    </div>
  );
}
