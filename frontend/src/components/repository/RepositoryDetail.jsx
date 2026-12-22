import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Navbar from "../Navbar";
import api from "../../api";

export default function RepositoryDetail() {
  const { id } = useParams(); const navigate = useNavigate();
  const [repo, setRepo] = useState(null); const [issues, setIssues] = useState([]); const [error, setError] = useState("");
  const [issue, setIssue] = useState({ title: "", description: "" }); const [busy, setBusy] = useState(false);
  const load = async () => { try { const [{ data: repository }, { data: issueList }] = await Promise.all([api.get(`/repo/${id}`), api.get(`/issue/all?repositoryId=${id}`)]); setRepo(repository); setIssues(issueList); } catch (err) { setError(err.response?.data?.error || "Unable to load repository"); } };
  useEffect(() => { load(); }, [id]);
  const owned = repo?.owner?._id === localStorage.getItem("userId") || repo?.owner === localStorage.getItem("userId");
  const createIssue = async (event) => { event.preventDefault(); setBusy(true); try { await api.post("/issue/create", { ...issue, repositoryId: id }); setIssue({ title: "", description: "" }); load(); } catch (err) { setError(err.response?.data?.error || "Unable to create issue"); } finally { setBusy(false); } };
  const updateIssue = async (issueId, status) => { await api.put(`/issue/update/${issueId}`, { status }); load(); };
  const star = async () => { await api.post(`/repo/${id}/star`); load(); };
  const remove = async () => { if (window.confirm("Delete this repository and all its issues?")) { await api.delete(`/repo/delete/${id}`); navigate("/"); } };
  if (error && !repo) return <><Navbar /><main className="page"><p className="form-error">{error}</p></main></>;
  if (!repo) return <><Navbar /><main className="page">Loading repository...</main></>;
  return <><Navbar /><main className="page"><Link to="/">← Back to repositories</Link><section className="repo-header"><div><h1>{repo.owner?.username || "You"} / {repo.name}</h1><p>{repo.description || "No description provided."}</p><span className="badge">{repo.visibility ? "Public" : "Private"}</span></div><div className="actions"><button onClick={star}>Star</button>{owned && <><button onClick={async () => { await api.patch(`/repo/toggle/${id}`); load(); }}>Make {repo.visibility ? "private" : "public"}</button><button className="danger" onClick={remove}>Delete</button></>}</div></section>
  <section className="panel"><h2>Issues ({issues.length})</h2>{issues.length === 0 ? <p>No issues yet.</p> : issues.map((item) => <article className="issue" key={item._id}><div><strong>{item.title}</strong><p>{item.description}</p></div><span className={`status ${item.status}`}>{item.status}</span>{owned && <button onClick={() => updateIssue(item._id, item.status === "open" ? "closed" : "open")}>Mark {item.status === "open" ? "closed" : "open"}</button>}</article>)}</section>
  <section className="panel"><h2>Open an issue</h2><form className="form compact" onSubmit={createIssue}><label>Title<input required value={issue.title} onChange={(e) => setIssue({ ...issue, title: e.target.value })} /></label><label>Description<textarea value={issue.description} onChange={(e) => setIssue({ ...issue, description: e.target.value })} /></label><button className="primary" disabled={busy}>{busy ? "Creating..." : "Submit issue"}</button></form></section></main></>;
}
