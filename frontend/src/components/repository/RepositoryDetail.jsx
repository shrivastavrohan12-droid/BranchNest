import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../Navbar";
import { useAuth } from "../../auth/useAuth";
import api from "../../api";

export default function RepositoryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const userId = currentUser || localStorage.getItem("userId");

  const [repo, setRepo] = useState(null);
  const [issues, setIssues] = useState([]);
  const [issueFilter, setIssueFilter] = useState("all");
  const [error, setError] = useState("");
  const [issue, setIssue] = useState({ title: "", description: "" });
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", description: "", content: "" });
  const [busy, setBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const [{ data: repository }, { data: issueList }] = await Promise.all([
        api.get(`/repo/${id}`),
        api.get(`/issue/all?repositoryId=${id}`),
      ]);
      setRepo(repository);
      setIssues(issueList);
      setEditForm({
        name: repository.name || "",
        description: repository.description || "",
        content: "",
      });
    } catch (err) {
      setError(err.response?.data?.error || "Unable to load repository");
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const owned = Boolean(
    repo && (repo.owner?._id === userId || repo.owner === userId)
  );

  const filteredIssues = useMemo(() => {
    if (issueFilter === "all") return issues;
    return issues.filter((item) => item.status === issueFilter);
  }, [issues, issueFilter]);

  const createIssue = async (event) => {
    event.preventDefault();
    const title = issue.title.trim();
    if (!title) {
      setError("Issue title is required.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await api.post("/issue/create", {
        title,
        description: issue.description.trim(),
        repositoryId: id,
      });
      setIssue({ title: "", description: "" });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to create issue");
    } finally {
      setBusy(false);
    }
  };

  const updateIssue = async (issueId, status) => {
    setActionBusy(true);
    setError("");
    try {
      await api.put(`/issue/update/${issueId}`, { status });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update issue");
    } finally {
      setActionBusy(false);
    }
  };

  const deleteIssue = async (issueId) => {
    if (!window.confirm("Delete this issue?")) return;
    setActionBusy(true);
    setError("");
    try {
      await api.delete(`/issue/delete/${issueId}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to delete issue");
    } finally {
      setActionBusy(false);
    }
  };

  const toggleStar = async () => {
    setActionBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/repo/${id}/star`);
      setRepo((prev) =>
        prev ? { ...prev, isStarred: data.starred, starCount: data.starCount } : prev
      );
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update star");
    } finally {
      setActionBusy(false);
    }
  };

  const toggleVisibility = async () => {
    setActionBusy(true);
    setError("");
    try {
      await api.patch(`/repo/toggle/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update visibility");
    } finally {
      setActionBusy(false);
    }
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    const trimmedName = editForm.name.trim();
    if (!trimmedName) {
      setError("Repository name cannot be empty.");
      return;
    }

    setActionBusy(true);
    setError("");
    try {
      await api.put(`/repo/update/${id}`, {
        name: trimmedName,
        description: editForm.description.trim(),
        content: editForm.content.trim() || undefined,
      });
      setEditing(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update repository");
    } finally {
      setActionBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Delete this repository and all its issues?")) return;
    setActionBusy(true);
    setError("");
    try {
      await api.delete(`/repo/delete/${id}`);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Unable to delete repository");
      setActionBusy(false);
    }
  };

  if (error && !repo) {
    return (
      <>
        <Navbar />
        <main className="page">
          <Link to="/">← Back to repositories</Link>
          <p className="form-error" role="alert">
            {error}
          </p>
        </main>
      </>
    );
  }

  if (!repo) {
    return (
      <>
        <Navbar />
        <main className="page">Loading repository...</main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <Link to="/">← Back to repositories</Link>

        <section className="repo-header">
          <div>
            <h1>
              {repo.owner?.username || "You"} / {repo.name}
            </h1>
            <p>{repo.description || "No description provided."}</p>
            <span className="badge">{repo.visibility ? "Public" : "Private"}</span>
          </div>

          <div className="actions">
            <button type="button" onClick={toggleStar} disabled={actionBusy}>
              {repo.isStarred ? "★ Starred" : "☆ Star"} ({repo.starCount || 0})
            </button>
            {owned && (
              <>
                <button type="button" onClick={() => setEditing((open) => !open)} disabled={actionBusy}>
                  {editing ? "Close editor" : "Edit"}
                </button>
                <button type="button" onClick={toggleVisibility} disabled={actionBusy}>
                  Make {repo.visibility ? "private" : "public"}
                </button>
                <button type="button" className="danger" onClick={remove} disabled={actionBusy}>
                  Delete
                </button>
              </>
            )}
          </div>
        </section>

        {error && (
          <p className="form-error panel-error" role="alert">
            {error}
          </p>
        )}

        {owned && editing && (
          <section className="panel">
            <h2>Edit repository</h2>
            <form className="form" onSubmit={saveEdit}>
              <label>
                Name
                <input
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </label>
              <label>
                Description
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </label>
              <label>
                Add file or note entry (optional)
                <input
                  value={editForm.content}
                  onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                  placeholder="e.g. README.md — Initial project overview"
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="primary" disabled={actionBusy}>
                  {actionBusy ? "Saving..." : "Save changes"}
                </button>
                <button type="button" className="secondary-btn" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="panel">
          <h2>Notes &amp; Files ({repo.content?.length || 0})</h2>
          {repo.content?.length ? (
            <ul className="content-list">
              {repo.content.map((entry, idx) => (
                <li key={`${idx}-${entry}`}>{entry}</li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">No notes or file entries yet.</p>
          )}
        </section>

        <section className="panel">
          <div className="section-header">
            <h2>Issues ({issues.length})</h2>
            {issues.length > 0 && (
              <div className="filter-group" role="group" aria-label="Filter issues by status">
                {["all", "open", "closed"].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`filter-btn${issueFilter === status ? " is-active" : ""}`}
                    onClick={() => setIssueFilter(status)}
                  >
                    {status[0].toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredIssues.length === 0 ? (
            <p className="muted-text">
              {issues.length === 0 ? "No issues yet." : `No ${issueFilter} issues.`}
            </p>
          ) : (
            filteredIssues.map((item) => (
              <article className="issue" key={item._id}>
                <div>
                  <strong>{item.title}</strong>
                  {item.description && <p>{item.description}</p>}
                </div>
                <span className={`status ${item.status}`}>{item.status}</span>
                {owned && (
                  <div className="issue-actions">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => updateIssue(item._id, item.status === "open" ? "closed" : "open")}
                    >
                      Mark {item.status === "open" ? "closed" : "open"}
                    </button>
                    <button
                      type="button"
                      className="danger"
                      disabled={actionBusy}
                      onClick={() => deleteIssue(item._id)}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </section>

        <section className="panel">
          <h2>Open an issue</h2>
          <form className="form compact" onSubmit={createIssue}>
            <label>
              Title
              <input
                required
                value={issue.title}
                onChange={(e) => setIssue({ ...issue, title: e.target.value })}
                placeholder="Describe the bug or request"
              />
            </label>
            <label>
              Description
              <textarea
                value={issue.description}
                onChange={(e) => setIssue({ ...issue, description: e.target.value })}
                placeholder="Steps to reproduce or extra context"
              />
            </label>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "Creating..." : "Submit issue"}
            </button>
          </form>
        </section>
      </main>
    </>
  );
}
