import { useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import StateView from '../components/StateView.jsx';
import Pill from '../components/Pill.jsx';
import Icon from '../components/Icon.jsx';
import Timeline from '../components/Timeline.jsx';
import NoteForm from '../components/NoteForm.jsx';
import DetailsCard from '../components/DetailsCard.jsx';

// Which button is valid in which status; mirrors the server's transition map.
const ACTION_FOR_STATUS = { triggered: 'acknowledge', acknowledged: 'resolve' };

function ActingAs({ users, value, onChange }) {
  return (
    <label className="inline-field">
      Acting as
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

function BackLink() {
  return (
    <Link to="/" className="back-link">
      <Icon name="back" size={14} width={2.2} /> Incidents
    </Link>
  );
}

export default function IncidentDetail() {
  const { id } = useParams();
  const { refreshSidebar } = useOutletContext();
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
      refreshSidebar();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (incident.status === 404) {
    return (
      <>
        <BackLink />
        <header className="page-header">
          <div>
            <h1>Incident not found</h1>
            <p className="page-sub">There is no incident with this id.</p>
          </div>
        </header>
      </>
    );
  }

  const data = incident.data;
  const action = data && ACTION_FOR_STATUS[data.status];

  return (
    <>
      <BackLink />
      <StateView
        loading={incident.loading && !data}
        error={incident.error}
        onRetry={incident.reload}
      >
        {data && (
          <>
            <header className="page-header">
              <div>
                <div className="header-pills">
                  <Pill kind="severity" value={data.severity} />
                  <Pill kind="status" value={data.status} />
                  <span className="subtle">{data.service}</span>
                </div>
                <h1>{data.title}</h1>
              </div>
              <div className="header-actions">
                {actionError && <span className="inline-error">{actionError}</span>}
                <ActingAs users={userList} value={actorId} onChange={setPickedActor} />
                {action && (
                  <button
                    className={`btn ${action === 'resolve' ? 'btn-success' : 'btn-dark'}`}
                    onClick={() => runAction(action)}
                    disabled={busy || !actorId}
                  >
                    <Icon name="check" width={2.4} />
                    {busy ? 'Working…' : action === 'acknowledge' ? 'Acknowledge' : 'Resolve'}
                  </button>
                )}
              </div>
            </header>

            <div className="detail-grid">
              <section className="card detail-main" aria-label="Timeline">
                <h2>Timeline</h2>
                <Timeline entries={data.timeline} />
                <NoteForm incidentId={id} actorId={actorId} onSaved={incident.reload} />
              </section>
              <DetailsCard incident={data} />
            </div>
          </>
        )}
      </StateView>
    </>
  );
}
