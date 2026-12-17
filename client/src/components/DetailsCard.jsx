import Avatar from './Avatar.jsx';

const when = (date) =>
  new Date(date).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

function duration(ms) {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
  return `${(seconds / 3600).toFixed(1)} h`;
}

export default function DetailsCard({ incident: i }) {
  return (
    <aside className="card detail-card" aria-label="Details">
      <h2>Details</h2>
      <dl>
        <dt>Service</dt>
        <dd>{i.service}</dd>
        <dt>Assignee</dt>
        <dd>
          {i.assignee ? (
            <span className="person">
              <Avatar name={i.assignee.name} /> {i.assignee.name}
            </span>
          ) : (
            'Unassigned'
          )}
        </dd>
        <dt>Alerts</dt>
        <dd>{i.alertCount}</dd>
        <dt>Escalation</dt>
        <dd>Level {i.escalationLevel}</dd>
        <dt>First seen</dt>
        <dd className="mono">{when(i.createdAt)}</dd>
        <dt>Last seen</dt>
        <dd className="mono">{when(i.lastSeenAt)}</dd>
        {i.acknowledgedAt && (
          <>
            <dt>Time to ack</dt>
            <dd>{duration(new Date(i.acknowledgedAt) - new Date(i.createdAt))}</dd>
          </>
        )}
      </dl>
    </aside>
  );
}
