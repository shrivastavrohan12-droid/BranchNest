import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import api from "../../api";

export default function CreateRepository() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", description: "", visibility: true });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setError("Repository name is required.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const { data } = await api.post("/repo/create", {
        name: trimmedName,
        description: form.description.trim(),
        visibility: form.visibility,
      });
      navigate(`/repo/${data.repository._id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to create repository");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="page">
        <Link to="/">← Back to repositories</Link>
        <h1>Create a new repository</h1>
        <form className="panel form" onSubmit={submit}>
          <label>
            Name
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="my-project"
            />
          </label>

          <label>
            Description (optional)
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short summary of what this repository does"
            />
          </label>

          <label className="check">
            <input
              type="checkbox"
              checked={form.visibility}
              onChange={(e) => setForm({ ...form, visibility: e.target.checked })}
            />
            Public repository
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="form-actions">
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Creating..." : "Create repository"}
            </button>
            <Link className="secondary-btn link-secondary" to="/">
              Cancel
            </Link>
          </div>
        </form>
      </main>
    </>
  );
}
