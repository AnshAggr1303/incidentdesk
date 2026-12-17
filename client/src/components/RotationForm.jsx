import { useState } from 'react';
import { api } from '../api/client.js';

// datetime-local wants local time without a zone, e.g. 2026-01-01T09:00.
function toLocalInput(date) {
  const d = new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function RotationForm({ rotation, users, onSaved }) {
  const [memberIds, setMemberIds] = useState(rotation?.members.map((m) => m._id) ?? []);
  const [shiftHours, setShiftHours] = useState(rotation?.shiftHours ?? 8);
  const [startsAt, setStartsAt] = useState(toLocalInput(rotation?.startsAt ?? new Date()));
  const [escalationMinutes, setEscalationMinutes] = useState(rotation?.escalationMinutes ?? 15);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const nameOf = (id) => users.find((u) => u._id === id)?.name ?? id;
  const available = users.filter((u) => !memberIds.includes(u._id));

  function move(index, step) {
    const next = [...memberIds];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setMemberIds(next);
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.put('/api/rotation', {
        members: memberIds,
        shiftHours: Number(shiftHours),
        startsAt: new Date(startsAt).toISOString(),
        escalationMinutes: Number(escalationMinutes),
      });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="rotation-form">
      <ol>
        {memberIds.map((id, index) => (
          <li key={id}>
            {nameOf(id)}{' '}
            <button type="button" disabled={index === 0} onClick={() => move(index, -1)}>
              ↑
            </button>
            <button
              type="button"
              disabled={index === memberIds.length - 1}
              onClick={() => move(index, 1)}
            >
              ↓
            </button>
            <button type="button" onClick={() => setMemberIds(memberIds.filter((m) => m !== id))}>
              Remove
            </button>
          </li>
        ))}
      </ol>
      <label>
        Add member{' '}
        <select
          value=""
          onChange={(e) => e.target.value && setMemberIds([...memberIds, e.target.value])}
        >
          <option value="">Choose…</option>
          {available.map((u) => (
            <option key={u._id} value={u._id}>
              {u.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Shift hours{' '}
        <input
          type="number"
          min="1"
          value={shiftHours}
          onChange={(e) => setShiftHours(e.target.value)}
        />
      </label>
      <label>
        Starts at{' '}
        <input
          type="datetime-local"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          required
        />
      </label>
      <label>
        Escalate after (min){' '}
        <input
          type="number"
          min="1"
          value={escalationMinutes}
          onChange={(e) => setEscalationMinutes(e.target.value)}
        />
      </label>
      <button type="submit" disabled={saving || memberIds.length === 0}>
        {saving ? 'Saving…' : 'Save rotation'}
      </button>
      {error && <span className="inline-error">{error}</span>}
    </form>
  );
}
