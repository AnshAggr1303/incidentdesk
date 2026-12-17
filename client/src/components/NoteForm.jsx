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
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add a note"
        rows={2}
      />
      <button type="submit" disabled={saving || !actorId}>
        {saving ? 'Saving…' : 'Add note'}
      </button>
      {error && <span className="inline-error">{error}</span>}
    </form>
  );
}
