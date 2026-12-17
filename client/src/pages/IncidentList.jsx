import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import StateView from '../components/StateView.jsx';
import Badge from '../components/Badge.jsx';
import SimulateAlertButton from '../components/SimulateAlertButton.jsx';

const LIMIT = 10;
const STATUSES = ['triggered', 'acknowledged', 'resolved'];
const SEVERITIES = ['critical', 'high', 'medium', 'low'];

function FilterSelect({ label, value, options, onChange }) {
  return (
    <label>
      {label}{' '}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function IncidentList() {
  const [filters, setFilters] = useState({ status: '', severity: '' });
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ page, limit: LIMIT });
  if (filters.status) params.set('status', filters.status);
  if (filters.severity) params.set('severity', filters.severity);
  const { data, error, loading, reload } = useApi(`/api/incidents?${params}`);

  function changeFilter(name, value) {
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  return (
    <section>
      <div className="toolbar">
        <h1>Incidents</h1>
        <FilterSelect
          label="Status"
          value={filters.status}
          options={STATUSES}
          onChange={(v) => changeFilter('status', v)}
        />
        <FilterSelect
          label="Severity"
          value={filters.severity}
          options={SEVERITIES}
          onChange={(v) => changeFilter('severity', v)}
        />
        <SimulateAlertButton onSent={reload} />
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
            <table>
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Service</th>
                  <th>Title</th>
                  <th>Alerts</th>
                  <th>Assignee</th>
                  <th>Last seen</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((i) => (
                  <tr key={i._id}>
                    <td>
                      <Badge value={i.severity} />
                    </td>
                    <td>
                      <Badge value={i.status} />
                    </td>
                    <td>{i.service}</td>
                    <td>
                      <Link to={`/incidents/${i._id}`}>{i.title}</Link>
                    </td>
                    <td>{i.alertCount}</td>
                    <td>{i.assignee?.name ?? 'Unassigned'}</td>
                    <td>{new Date(i.lastSeenAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pager">
              <button onClick={() => setPage(page - 1)} disabled={page <= 1}>
                Previous
              </button>
              <span>
                Page {data.page} of {totalPages}
              </span>
              <button onClick={() => setPage(page + 1)} disabled={page >= totalPages}>
                Next
              </button>
            </div>
          </>
        )}
      </StateView>
    </section>
  );
}
