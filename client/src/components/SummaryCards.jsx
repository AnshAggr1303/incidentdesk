const dash = '—';

function Card({ label, value, tone, dot }) {
  return (
    <div className="card summary-card">
      <div className="summary-label">
        {dot && <span className="dot dot-critical" />}
        {label}
      </div>
      <div className={`summary-value ${tone ?? ''}`}>{value ?? dash}</div>
    </div>
  );
}

export default function SummaryCards({ summary }) {
  return (
    <section className="summary" aria-label="Summary">
      <Card label="Open" value={summary.open} />
      <Card label="Critical" value={summary.critical} tone="critical-text" dot />
      <Card label="Unacknowledged" value={summary.unacknowledged} />
      <Card label="Resolved (7 days)" value={summary.resolved} />
    </section>
  );
}
