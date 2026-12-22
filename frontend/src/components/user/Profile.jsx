import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../Navbar";
import HeatMapProfile from "./HeatMap";
import api from "../../api";
import "./profile.css";

export default function Profile() {
  const [user, setUser] = useState(null); const [error, setError] = useState(""); const userId = localStorage.getItem("userId");
  useEffect(() => { api.get(`/userProfile/${userId}`).then(({ data }) => setUser(data)).catch((err) => setError(err.response?.data?.error || "Unable to load profile")); }, [userId]);
  if (!user) return <><Navbar /><main className="page">{error || "Loading profile..."}</main></>;
  return <><Navbar /><main className="profile-page"><aside className="profile-card"><div className="avatar">{user.username?.slice(0, 1).toUpperCase()}</div><h1>{user.username}</h1><p>{user.email}</p><div className="counts"><span>{user.repositories?.length || 0} repositories</span><span>{user.followedUsers?.length || 0} following</span></div></aside><section className="profile-content"><HeatMapProfile /><h2>Repositories</h2><div className="repo-grid">{user.repositories?.length ? user.repositories.map((repo) => <Link className="repo-card" to={`/repo/${repo._id}`} key={repo._id}><strong>{repo.name}</strong><p>{repo.description || "No description"}</p></Link>) : <p>No repositories yet.</p>}</div></section></main></>;
}
