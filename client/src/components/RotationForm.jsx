import { useState } from 'react';
import { api } from '../api/client.js';
import Avatar from './Avatar.jsx';

// datetime-local wants local time without a zone, e.g. 2026-01-01T09:00.
function toLocalInput(date) {
  const d = new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// Renders two cards (rotation order, settings) inside one form so a single Save covers both.
export default function RotationForm({ rotation, users, onSaved }) {
  const [memberIds, setMemberIds] = useState(rotation?.members.map((m) => m._id) ?? []);
  const [shiftHours, setShiftHours] = useState(rotation?.shiftHours ?? 8);
  const [startsAt, setStartsAt] = useState(toLocalInput(rotation?.startsAt ?? new Date()));
  const [escalationMinutes, setEscalationMinutes] = useState(rotation?.escalationMinutes ?? 15);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const onCallId = rotation?.onCallNow?._id;
  const userOf = (id) => users.find((u) => u._id === id);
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
      <section className="card area-rotation" aria-label="Rotation">
        <div className="card-head">
          <h2>Rotation order</h2>
          {error && <span className="inline-error">{error}</span>}
          <button
            type="submit"
            className="btn btn-dark"
            disabled={saving || memberIds.length === 0}
          >
            {saving ? 'Saving…' : 'Save rotation'}
          </button>
        </div>
        <ol className="rotation-list">
          {memberIds.map((id, index) => {
            const user = userOf(id);
            const name = user?.name ?? id;
            return (
              <li key={id} className={id === onCallId ? 'on-call' : ''}>
                <span className="order mono">{index + 1}</span>
                <Avatar name={name} size={32} />
                <div className="grow">
                  <div className="person-name">
                    {name} {id === onCallId && <span className="tag">On call</span>}
                  </div>
                  <div className="subtle">{user?.email}</div>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={index === 0}
                    aria-label={`Move ${name} up`}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={index === memberIds.length - 1}
                    aria-label={`Move ${name} down`}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    aria-label={`Remove ${name}`}
                    onClick={() => setMemberIds(memberIds.filter((m) => m !== id))}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="card-footer">
          <label className="inline-field">
            Add member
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
        </div>
      </section>

      <section className="card area-settings" aria-label="Rotation settings">
        <h2>Settings</h2>
        <div className="settings-grid">
          <label className="field">
            Shift hours
            <input
              type="number"
              min="1"
              value={shiftHours}
              onChange={(e) => setShiftHours(e.target.value)}
            />
          </label>
          <label className="field">
            Escalate after (min)
            <input
              type="number"
              min="1"
              value={escalationMinutes}
              onChange={(e) => setEscalationMinutes(e.target.value)}
            />
          </label>
          <label className="field wide">
            Rotation starts
            <input
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              required
            />
          </label>
        </div>
      </section>
    </form>
  );
}
