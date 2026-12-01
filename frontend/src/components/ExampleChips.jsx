const EXAMPLES = [
  "Python backend engineer",
  "React frontend developer",
  "Data analyst with SQL",
  "QA automation engineer",
];

export default function ExampleChips({ onPick, disabled }) {
  return (
    <div className="examples">
      <span className="examples-label">Search examples</span>
      {EXAMPLES.map((text) => (
        <button
          type="button"
          key={text}
          className="example"
          onClick={() => onPick(text)}
          disabled={disabled}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
