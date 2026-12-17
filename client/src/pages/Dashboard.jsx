import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import StateView from '../components/StateView.jsx';

const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const WINDOWS = [
  { days: 1, label: '24 h' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
];

function ResponseCard({ title, hint, value }) {
  return (
    <div className="card response-card">
      <div className="response-title">{title}</div>
      <div className="subtle">{hint}</div>
      <div className="response-value">
        {value === null ? '—' : value}
        {value !== null && <span className="unit">min</span>}
      </div>
    </div>
  );
}

function NoisiestServices({ services }) {
  const max = Math.max(...services.map((s) => s.alertCount));
  return (
    <section className="card" aria-label="Noisiest services">
      <div className="card-head">
        <h2>Noisiest services</h2>
      </div>
      <StateView isEmpty={services.length === 0} emptyText="No alerts in this window.">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Alerts</th>
                <th className="right">Incidents</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.service}>
                  <th scope="row">{s.service}</th>
                  <td>
                    <div className="bar-row">
                      <div className="bar-track">
                        <div className="bar" style={{ width: `${(s.alertCount / max) * 100}%` }} />
                      </div>
                      <span className="mono">{s.alertCount}</span>
                    </div>
                  </td>
                  <td className="right">{s.incidentCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </StateView>
    </section>
  );
}

export default function Dashboard() {
  const [days, setDays] = useState(7);
  const { data, error, loading, reload } = useApi(`/api/dashboard?days=${days}`);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-sub">Response times and noise for incidents created in the window.</p>
        </div>
        <div className="seg" role="group" aria-label="Window">
          {WINDOWS.map((w) => (
            <button
              key={w.days}
              className={w.days === days ? 'on' : ''}
              onClick={() => setDays(w.days)}
            >
              {w.label}
            </button>
          ))}
        </div>
      </header>

      <StateView loading={loading && !data} error={error} onRetry={reload}>
        {data && (
          <>
            <section aria-label="Open incidents by severity">
              <h2 className="eyebrow-dark">
                Open now · {SEVERITIES.reduce((sum, s) => sum + data.openBySeverity[s], 0)}
              </h2>
              <div className="tiles">
                {SEVERITIES.map((s) => (
                  <div className={`card tile tile-${s}`} key={s}>
                    <div className="tile-label">{s.charAt(0).toUpperCase() + s.slice(1)}</div>
                    <div className="tile-value">{data.openBySeverity[s]}</div>
                  </div>
                ))}
              </div>
            </section>

            <div className="dashboard-row">
              <section className="response" aria-label="Response times">
                <ResponseCard
                  title="MTTA"
                  hint="Mean time to acknowledge"
                  value={data.mttaMinutes}
                />
                <ResponseCard title="MTTR" hint="Mean time to resolve" value={data.mttrMinutes} />
              </section>
              <NoisiestServices services={data.noisiestServices} />
            </div>
          </>
        )}
      </StateView>
    </>
  );
}
