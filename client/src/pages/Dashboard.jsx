import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import StateView from '../components/StateView.jsx';
import Badge from '../components/Badge.jsx';

const SEVERITIES = ['critical', 'high', 'medium', 'low'];
const minutes = (value) => (value === null ? '—' : `${value} min`);

export default function Dashboard() {
  const [days, setDays] = useState(7);
  const { data, error, loading, reload } = useApi(`/api/dashboard?days=${days}`);

  return (
    <section>
      <div className="toolbar">
        <h1>Dashboard</h1>
        <label>
          Window{' '}
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={1}>Last 1 day</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </label>
      </div>

      <StateView loading={loading && !data} error={error} onRetry={reload}>
        {data && (
          <>
            <h2>Open incidents</h2>
            <div className="tiles">
              {SEVERITIES.map((s) => (
                <div className="tile" key={s}>
                  <Badge value={s} />
                  <strong>{data.openBySeverity[s]}</strong>
                </div>
              ))}
            </div>

            <h2>Response times</h2>
            <div className="tiles">
              <div className="tile">
                MTTA <strong>{minutes(data.mttaMinutes)}</strong>
              </div>
              <div className="tile">
                MTTR <strong>{minutes(data.mttrMinutes)}</strong>
              </div>
            </div>

            <h2>Noisiest services</h2>
            <StateView
              isEmpty={data.noisiestServices.length === 0}
              emptyText="No alerts in this window."
            >
              <table>
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Alerts</th>
                    <th>Incidents</th>
                  </tr>
                </thead>
                <tbody>
                  {data.noisiestServices.map((s) => (
                    <tr key={s.service}>
                      <td>{s.service}</td>
                      <td>{s.alertCount}</td>
                      <td>{s.incidentCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </StateView>
          </>
        )}
      </StateView>
    </section>
  );
}
