import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { useSummary } from '../hooks/useSummary.js';
import StateView from '../components/StateView.jsx';
import Pill from '../components/Pill.jsx';
import Avatar from '../components/Avatar.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import SimulateAlertButton from '../components/SimulateAlertButton.jsx';

const LIMIT = 10;
const STATUSES = ['', 'triggered', 'acknowledged', 'resolved'];
const SEVERITIES = ['critical', 'high', 'medium', 'low'];

function timeAgo(date) {
  const minutes = Math.floor((Date.now() - new Date(date)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

function StatusSegments({ value, onChange }) {
  return (
    <div className="seg" role="group" aria-label="Status">
      {STATUSES.map((s) => (
        <button key={s} className={s === value ? 'on' : ''} onClick={() => onChange(s)}>
          {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
        </button>
      ))}
    </div>
  );
}

function IncidentRow({ incident: i }) {
  return (
    <tr>
      <td>
        <Pill kind="severity" value={i.severity} />
      </td>
      <td>
        <Link to={`/incidents/${i._id}`} className={`incident-link ${i.isOpen ? '' : 'closed'}`}>
          {i.title}
        </Link>
        <div className="subtle">{i.service}</div>
      </td>
      <td>
        <Pill kind="status" value={i.status} />
      </td>
      <td className="mono">
        {i.alertCount > 1 ? <span className="chip">×{i.alertCount}</span> : 1}
      </td>
      <td>
        {i.assignee ? (
          <span className="person">
            <Avatar name={i.assignee.name} /> {i.assignee.name}
          </span>
        ) : (
          <span className="muted">Unassigned</span>
        )}
      </td>
      <td className="muted">{timeAgo(i.lastSeenAt)}</td>
    </tr>
  );
}

export default function IncidentList() {
  const { refreshSidebar } = useOutletContext();
  const [filters, setFilters] = useState({ status: '', severity: '' });
  const [page, setPage] = useState(1);
  const summary = useSummary();

  const params = new URLSearchParams({ page, limit: LIMIT });
  if (filters.status) params.set('status', filters.status);
  if (filters.severity) params.set('severity', filters.severity);
  const { data, error, loading, reload } = useApi(`/api/incidents?${params}`);

  function changeFilter(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  }

  function afterSimulate() {
    reload();
    summary.reload();
    refreshSidebar();
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;
  const first = data && data.total > 0 ? (data.page - 1) * LIMIT + 1 : 0;
  const last = data ? Math.min(data.page * LIMIT, data.total) : 0;

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Incidents</h1>
          <p className="page-sub">Repeat alerts are grouped into the open incident.</p>
        </div>
        <SimulateAlertButton onSent={afterSimulate} />
      </header>

      <SummaryCards summary={summary} />

      <section className="card">
        <div className="card-toolbar">
          <StatusSegments value={filters.status} onChange={(v) => changeFilter('status', v)} />
          <label className="inline-field">
            Severity
            <select
              value={filters.severity}
              onChange={(e) => changeFilter('severity', e.target.value)}
            >
              <option value="">All</option>
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <StateView
          loading={loading && !data}
          error={error}
          isEmpty={data?.data.length === 0}
          emptyText="No incidents match. Try “Simulate alert”."
          onRetry={reload}
        >
          {data && (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Severity</th>
                      <th>Incident</th>
                      <th>Status</th>
                      <th>Alerts</th>
                      <th>Assignee</th>
                      <th>Last seen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.data.map((i) => (
                      <IncidentRow key={i._id} incident={i} />
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card-footer">
                <span>
                  Showing {first}–{last} of {data.total}
                </span>
                <div className="pager">
                  <button
                    className="btn btn-sm"
                    onClick={() => setPage(page - 1)}
                    disabled={page <= 1}
                  >
                    Previous
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </StateView>
      </section>
    </>
  );
}
