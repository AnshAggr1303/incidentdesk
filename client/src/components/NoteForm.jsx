import { useState } from 'react';
import { api } from '../api/client.js';

export default function NoteForm({ incidentId, actorId, onSaved }) {
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (!text.trim()) {
      setError('Write something first');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/incidents/${incidentId}/notes`, { actorId, text });
      setText('');
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="note-form">
      <label htmlFor="note">Add a note</label>
      <textarea
        id="note"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What did you find or change?"
        rows={3}
      />
      <div className="form-actions">
        {error && <span className="inline-error">{error}</span>}
        <button className="btn btn-dark" type="submit" disabled={saving || !actorId}>
          {saving ? 'Saving…' : 'Add note'}
        </button>
      </div>
    </form>
  );
}
