import { useState } from 'react';
import { api } from '../api/client.js';

export default function AddUserForm({ onAdded }) {
  const [form, setForm] = useState({ name: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post('/api/users', form);
      setForm({ name: '', email: '' });
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack">
      <label className="field">
        Name
        <input
          placeholder="Full name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
      </label>
      <label className="field">
        Email
        <input
          type="email"
          placeholder="name@company.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
      </label>
      {error && <span className="inline-error">{error}</span>}
      <button type="submit" className="btn" disabled={saving}>
        {saving ? 'Adding…' : 'Add person'}
      </button>
    </form>
  );
}
