import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import HeatMapProfile from "./HeatMap";
import { useAuth } from "../../auth/useAuth";
import api from "../../api";
import "./profile.css";

export default function Profile() {
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const userId = currentUser || localStorage.getItem("userId");

  const [user, setUser] = useState(null);
  const [people, setPeople] = useState([]);
  const [tab, setTab] = useState("repositories");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [activityRefresh, setActivityRefresh] = useState(0);
  const [settingsForm, setSettingsForm] = useState({
    username: "",
    email: "",
    password: "",
  });

  const loadProfile = useCallback(async () => {
    if (!userId) return;
    try {
      setError("");
      const [{ data: profileData }, { data: allUsers }] = await Promise.all([
        api.get(`/userProfile/${userId}`),
        api.get("/allUsers"),
      ]);
      setUser(profileData);
      setPeople((allUsers || []).filter((person) => person._id !== userId));
      setSettingsForm({
        username: profileData.username || "",
        email: profileData.email || "",
        password: "",
      });
    } catch (err) {
      setError(err.response?.data?.error || "Unable to load profile");
    }
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const toggleFollow = async (targetId) => {
    setBusyId(targetId);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post(`/user/${targetId}/follow`);
      setUser((prev) => {
        if (!prev) return prev;
        const current = prev.followedUsers || [];
        const followedUsers = data.following
          ? [...current, targetId]
          : current.filter((id) => id !== targetId);
        return { ...prev, followedUsers };
      });
      setActivityRefresh((n) => n + 1);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update follow state");
    } finally {
      setBusyId("");
    }
  };

  const updateProfile = async (event) => {
    event.preventDefault();
    const payload = {
      username: settingsForm.username.trim(),
      email: settingsForm.email.trim(),
    };
    if (settingsForm.password) {
      payload.password = settingsForm.password;
    }

    setSavingProfile(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.put(`/updateProfile/${userId}`, payload);
      setUser(data);
      setSettingsForm((prev) => ({ ...prev, password: "" }));
      setNotice("Profile updated.");
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const deleteAccount = async () => {
    if (!window.confirm("Delete your account and all repositories? This cannot be undone.")) return;
    setSavingProfile(true);
    setError("");
    try {
      await api.delete(`/deleteProfile/${userId}`);
      logout();
      navigate("/auth");
    } catch (err) {
      setError(err.response?.data?.error || "Unable to delete profile");
      setSavingProfile(false);
    }
  };

  if (!user) {
    return (
      <>
        <Navbar />
        <main className="page">
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : (
            "Loading profile..."
          )}
        </main>
      </>
    );
  }

  const followedSet = new Set((user.followedUsers || []).map((id) => String(id)));

  return (
    <>
      <Navbar />
      <main className="profile-page">
        <aside className="profile-card">
          <img
            className="avatar"
            src="/brand/default-avatar.svg"
            alt={`${user.username} avatar`}
          />
          <h1>{user.username}</h1>
          <p>{user.email}</p>
          <div className="counts">
            <span>{user.repositories?.length || 0} repositories</span>
            <span>{user.starRepos?.length || 0} starred</span>
            <span>{user.followedUsers?.length || 0} following</span>
          </div>
        </aside>

        <section className="profile-content">
          <HeatMapProfile refreshKey={activityRefresh} />

          <div className="profile-tabs" role="tablist" aria-label="Profile sections">
            {[
              { id: "repositories", label: `Repositories (${user.repositories?.length || 0})` },
              { id: "starred", label: `Starred (${user.starRepos?.length || 0})` },
              { id: "people", label: `People (${people.length})` },
              { id: "settings", label: "Settings" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`tab-btn${tab === item.id ? " is-active" : ""}`}
                onClick={() => {
                  setTab(item.id);
                  setError("");
                  setNotice("");
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && <p className="form-notice">{notice}</p>}

          {tab === "repositories" && (
            <div className="repo-grid">
              {user.repositories?.length ? (
                user.repositories.map((repo) => (
                  <Link className="repo-card" to={`/repo/${repo._id}`} key={repo._id}>
                    <div className="repo-card-top">
                      <strong>{repo.name}</strong>
                      <span className="badge">{repo.visibility ? "Public" : "Private"}</span>
                    </div>
                    <p>{repo.description || "No description"}</p>
                  </Link>
                ))
              ) : (
                <p className="muted-text">No repositories yet.</p>
              )}
            </div>
          )}

          {tab === "starred" && (
            <div className="repo-grid">
              {user.starRepos?.length ? (
                user.starRepos.map((repo) => (
                  <Link className="repo-card" to={`/repo/${repo._id}`} key={repo._id}>
                    <div className="repo-card-top">
                      <strong>{repo.name}</strong>
                      <span className="badge">{repo.visibility ? "Public" : "Private"}</span>
                    </div>
                    <p>{repo.description || "No description"}</p>
                  </Link>
                ))
              ) : (
                <p className="muted-text">No starred repositories yet.</p>
              )}
            </div>
          )}

          {tab === "people" && (
            <div className="people-list">
              {people.length ? (
                people.map((person) => {
                  const isFollowing = followedSet.has(String(person._id));
                  return (
                    <div className="person-card" key={person._id}>
                      <div className="person-info">
                        <img
                          className="person-avatar"
                          src="/brand/default-avatar.svg"
                          alt={`${person.username} avatar`}
                        />
                        <strong>{person.username}</strong>
                      </div>
                      <button
                        type="button"
                        className={isFollowing ? "secondary-btn" : "primary"}
                        disabled={busyId === person._id}
                        onClick={() => toggleFollow(person._id)}
                      >
                        {busyId === person._id ? "Updating..." : isFollowing ? "Unfollow" : "Follow"}
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="muted-text">No other users registered yet.</p>
              )}
            </div>
          )}

          {tab === "settings" && (
            <div className="panel settings-panel">
              <form className="form" onSubmit={updateProfile}>
                <label>
                  Username
                  <input
                    required
                    minLength={2}
                    value={settingsForm.username}
                    onChange={(e) => setSettingsForm({ ...settingsForm, username: e.target.value })}
                  />
                </label>

                <label>
                  Email address
                  <input
                    type="email"
                    required
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  />
                </label>

                <label>
                  New password (leave blank to keep current)
                  <input
                    type="password"
                    minLength={6}
                    value={settingsForm.password}
                    onChange={(e) => setSettingsForm({ ...settingsForm, password: e.target.value })}
                    placeholder="At least 6 characters"
                  />
                </label>

                <button type="submit" className="primary" disabled={savingProfile}>
                  {savingProfile ? "Saving..." : "Update profile"}
                </button>
              </form>

              <div className="danger-zone">
                <h3>Danger zone</h3>
                <p>Deleting your account permanently removes your profile, repositories, and issues.</p>
                <button
                  type="button"
                  className="danger-btn"
                  disabled={savingProfile}
                  onClick={deleteAccount}
                >
                  Delete account
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
