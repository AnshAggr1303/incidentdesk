function describe(entry) {
  const actor = entry.actor?.name ?? 'System';
  const to = entry.to?.name ?? 'someone';
  switch (entry.type) {
    case 'created':
      return 'Incident created';
    case 'assigned':
      return `Assigned to ${to}`;
    case 'acknowledged':
      return `Acknowledged by ${actor}`;
    case 'escalated':
      return `Escalated to ${to}`;
    case 'resolved':
      return `Resolved by ${actor}`;
    case 'note_added':
      return `${actor} added a note: ${entry.text}`;
    default:
      return entry.type;
  }
}

// The server stores entries in the order they happened, so no sorting is needed.
export default function Timeline({ entries }) {
  return (
    <ol className="timeline">
      {entries.map((entry, index) => (
        <li key={index}>
          <time>{new Date(entry.at).toLocaleString()}</time> {describe(entry)}
        </li>
      ))}
    </ol>
  );
}
