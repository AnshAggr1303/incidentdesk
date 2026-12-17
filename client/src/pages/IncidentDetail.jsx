import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import StateView from '../components/StateView.jsx';
import Badge from '../components/Badge.jsx';
import Timeline from '../components/Timeline.jsx';
import NoteForm from '../components/NoteForm.jsx';

// Which button is valid in which status; mirrors the server's transition map.
const ACTION_FOR_STATUS = { triggered: 'acknowledge', acknowledged: 'resolve' };

function ActingAs({ users, value, onChange }) {
  return (
    <label>
      Acting as{' '}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {users.map((u) => (
          <option key={u._id} value={u._id}>
            {u.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function IncidentDetail() {
  const { id } = useParams();
  const incident = useApi(`/api/incidents/${id}`);
  const users = useApi('/api/users?limit=100');
  const [pickedActor, setPickedActor] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const userList = users.data?.data ?? [];
  const actorId = pickedActor || userList[0]?._id || '';

  async function runAction(action) {
    setBusy(true);
    setActionError(null);
    try {
      await api.post(`/api/incidents/${id}/${action}`, { actorId });
      incident.reload();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (incident.status === 404) {
    return (
      <section>
        <h1>Incident not found</h1>
        <p className="state">
          There is no incident with this id. <Link to="/">Back to incidents</Link>
        </p>
      </section>
    );
  }

  const data = incident.data;
  const action = data && ACTION_FOR_STATUS[data.status];

  return (
    <section>
      <p>
        <Link to="/">← Incidents</Link>
      </p>
      <StateView
        loading={incident.loading && !data}
        error={incident.error}
        onRetry={incident.reload}
      >
        {data && (
          <>
            <h1>{data.title}</h1>
            <p className="meta">
              <Badge value={data.severity} /> <Badge value={data.status} /> · {data.service} ·
              Assignee: {data.assignee?.name ?? 'Unassigned'} · Alerts: {data.alertCount} ·
              Escalation level: {data.escalationLevel}
            </p>

            <div className="toolbar">
              <ActingAs users={userList} value={actorId} onChange={setPickedActor} />
              {action && (
                <button onClick={() => runAction(action)} disabled={busy || !actorId}>
                  {busy ? 'Working…' : action === 'acknowledge' ? 'Acknowledge' : 'Resolve'}
                </button>
              )}
              {actionError && <span className="inline-error">{actionError}</span>}
            </div>

            <h2>Timeline</h2>
            <Timeline entries={data.timeline} />
            <NoteForm incidentId={id} actorId={actorId} onSaved={incident.reload} />
          </>
        )}
      </StateView>
    </section>
  );
}
