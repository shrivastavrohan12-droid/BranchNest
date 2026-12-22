import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../Navbar";
import api from "../../api";
import "./dashboard.css";

export default function Dashboard() {
  const [repositories, setRepositories] = useState([]); const [suggested, setSuggested] = useState([]); const [query, setQuery] = useState(""); const [error, setError] = useState("");
  const userId = localStorage.getItem("userId");
  useEffect(() => { Promise.all([api.get(`/repo/user/${userId}`), api.get("/repo/all")]).then(([mine, all]) => { setRepositories(mine.data.repositories || []); setSuggested((all.data || []).filter((r) => r.owner?._id !== userId).slice(0, 6)); }).catch((err) => setError(err.response?.data?.error || "Unable to load repositories")); }, [userId]);
  const filtered = useMemo(() => repositories.filter((repo) => repo.name.toLowerCase().includes(query.toLowerCase())), [repositories, query]);
  return <><Navbar /><main className="dashboard"><aside className="sidebar"><h3>Suggested repositories</h3>{suggested.length ? suggested.map((repo) => <Link className="suggestion" to={`/repo/${repo._id}`} key={repo._id}><strong>{repo.name}</strong><span>{repo.description || "No description"}</span></Link>) : <p>No public suggestions yet.</p>}</aside><section className="repo-list"><div className="list-title"><div><h1>Your repositories</h1><p>Build, organize, and share your projects.</p></div><Link className="primary link-button" to="/create">New repository</Link></div>{error && <p className="form-error">{error}</p>}<input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a repository..." />{filtered.length ? filtered.map((repo) => <Link className="repo-card" to={`/repo/${repo._id}`} key={repo._id}><strong>{repo.name}</strong><p>{repo.description || "No description"}</p><span className="badge">{repo.visibility ? "Public" : "Private"}</span></Link>) : <div className="empty"><h2>No repositories found</h2><p>Create your first repository to get started.</p><Link className="primary link-button" to="/create">Create repository</Link></div>}</section></main></>;
}
