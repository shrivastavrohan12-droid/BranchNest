import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../Navbar";
import { useAuth } from "../../auth/useAuth";
import api from "../../api";
import "./dashboard.css";

export default function Dashboard() {
  const [repositories, setRepositories] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { currentUser } = useAuth();
  const userId = currentUser || localStorage.getItem("userId");

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    Promise.all([api.get(`/repo/user/${userId}`), api.get("/repo/all")])
      .then(([mine, all]) => {
        if (cancelled) return;
        setRepositories(mine.data.repositories || []);
        setSuggested((all.data || []).filter((repo) => repo.owner?._id !== userId).slice(0, 6));
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.error || "Unable to load repositories");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return repositories;
    return repositories.filter(
      (repo) =>
        repo.name.toLowerCase().includes(normalized) ||
        (repo.description || "").toLowerCase().includes(normalized)
    );
  }, [repositories, query]);

  return (
    <>
      <Navbar />
      <main className="dashboard">
        <aside className="sidebar">
          <h3>Suggested repositories</h3>
          {loading ? (
            <p className="muted-text">Loading suggestions...</p>
          ) : suggested.length ? (
            suggested.map((repo) => (
              <Link className="suggestion" to={`/repo/${repo._id}`} key={repo._id}>
                <strong>
                  {repo.owner?.username ? `${repo.owner.username} / ${repo.name}` : repo.name}
                </strong>
                <span>{repo.description || "No description"}</span>
              </Link>
            ))
          ) : (
            <p className="muted-text">No public suggestions yet.</p>
          )}
        </aside>

        <section className="repo-list">
          <div className="list-title">
            <div>
              <h1>Your repositories</h1>
              <p>Build, organize, and share your projects.</p>
            </div>
            <Link className="primary link-button" to="/create">
              New repository
            </Link>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <input
            className="search"
            type="search"
            aria-label="Find a repository"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a repository..."
          />

          {loading ? (
            <div className="empty">
              <p>Loading repositories...</p>
            </div>
          ) : filtered.length ? (
            filtered.map((repo) => (
              <Link className="repo-card" to={`/repo/${repo._id}`} key={repo._id}>
                <div className="repo-card-top">
                  <strong>{repo.name}</strong>
                  <span className="badge">{repo.visibility ? "Public" : "Private"}</span>
                </div>
                <p>{repo.description || "No description"}</p>
              </Link>
            ))
          ) : repositories.length > 0 ? (
            <div className="empty">
              <h2>No matching repositories</h2>
              <p>No repositories matched &ldquo;{query.trim()}&rdquo;.</p>
              <button type="button" className="secondary-btn" onClick={() => setQuery("")}>
                Clear search
              </button>
            </div>
          ) : (
            <div className="empty">
              <h2>No repositories found</h2>
              <p>Create your first repository to get started.</p>
              <Link className="primary link-button" to="/create">
                Create repository
              </Link>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
