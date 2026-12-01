import { API_URL } from "../api.js";

const DEVELOPER = "Kuwar Vishwajeet Singh";
const GITHUB_URL = import.meta.env.VITE_GITHUB_URL || "";
const LINKEDIN_URL = import.meta.env.VITE_LINKEDIN_URL || "";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="dev">
        <div>
          <p className="dev-line">
            Designed &amp; developed by <strong>{DEVELOPER}</strong>
          </p>
          <p className="muted small">
            Built with FastAPI, FastEmbed, SQLite, NumPy and React.
          </p>
        </div>
      </div>

      <p className="links">
        <a href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
          API docs
        </a>
        {GITHUB_URL && (
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
        )}
        {LINKEDIN_URL && (
          <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        )}
      </p>

      <p className="muted small">
        All listings and companies are synthetic and fictional. &copy; {new Date().getFullYear()}{" "}
        {DEVELOPER}
      </p>
    </footer>
  );
}
