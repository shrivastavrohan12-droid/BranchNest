import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../Navbar";
import api from "../../api";

export default function CreateRepository() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", description: "", visibility: true });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try { const { data } = await api.post("/repo/create", form); navigate(`/repo/${data.repository._id}`); }
    catch (err) { setError(err.response?.data?.error || "Unable to create repository"); }
    finally { setSaving(false); }
  };
  return <><Navbar /><main className="page"><h1>Create a new repository</h1><form className="panel form" onSubmit={submit}>
    <label>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="my-project" /></label>
    <label>Description (optional)<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
    <label className="check"><input type="checkbox" checked={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.checked })} /> Public repository</label>
    {error && <p className="form-error">{error}</p>}<button className="primary" disabled={saving}>{saving ? "Creating..." : "Create repository"}</button>
  </form></main></>;
}
