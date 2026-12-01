export default function TopBar({ theme, onToggleTheme, savedCount, onToggleSaved, savedOpen }) {
  return (
    <div className="topbar">
      <a className="brand" href="/" aria-label="Mini Job Search home">
        <span>Mini Job Search</span>
      </a>
      <div className="topbar-actions">
        <button type="button" className="ghost" onClick={onToggleSaved} aria-pressed={savedOpen}>
          Saved jobs <span className="count">{savedCount}</span>
        </button>
        <button
          type="button"
          className="ghost icon"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          {theme === "dark" ? "Light" : "Dark"}
        </button>
      </div>
    </div>
  );
}
