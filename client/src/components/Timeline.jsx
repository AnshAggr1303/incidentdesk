import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

const clock = (at) =>
  new Date(at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

// One icon and one sentence per event type.
const EVENTS = {
  created: { icon: 'alert', tone: 'danger', text: () => <b>Incident created</b> },
  assigned: {
    icon: 'person',
    tone: 'indigo',
    text: (e) => (
      <>
        Assigned to <b>{e.to?.name ?? 'someone'}</b>
      </>
    ),
  },
  acknowledged: {
    icon: 'check',
    tone: 'info',
    text: (e) => (
      <>
        <b>Acknowledged</b> by {e.actor?.name ?? 'System'}
      </>
    ),
  },
  escalated: {
    icon: 'up',
    tone: 'warn',
    text: (e) => (
      <>
        <b>Escalated</b> to {e.to?.name ?? 'someone'}
      </>
    ),
  },
  resolved: {
    icon: 'check',
    tone: 'success',
    text: (e) => (
      <>
        <b>Resolved</b> by {e.actor?.name ?? 'System'}
      </>
    ),
  },
};

function Marker({ entry }) {
  if (entry.type === 'note_added') return <Avatar name={entry.actor?.name ?? 'System'} size={28} />;
  const event = EVENTS[entry.type];
  return (
    <span className={`tl-icon tone-${event.tone}`}>
      <Icon name={event.icon} size={14} width={2.4} />
    </span>
  );
}

function Body({ entry }) {
  if (entry.type === 'note_added') {
    return (
      <>
        <div>
          <b>{entry.actor?.name ?? 'System'}</b> added a note
        </div>
        <div className="note-bubble">{entry.text}</div>
      </>
    );
  }
  return <div>{EVENTS[entry.type].text(entry)}</div>;
}

// The server stores entries in the order they happened, so no sorting is needed.
export default function Timeline({ entries }) {
  return (
    <ol className="timeline">
      {entries.map((entry, index) => (
        <li key={index}>
          <div className="tl-marker">
            <Marker entry={entry} />
            <span className="tl-line" />
          </div>
          <div className="tl-body">
            <Body entry={entry} />
            <time className="mono">{clock(entry.at)}</time>
          </div>
        </li>
      ))}
    </ol>
  );
}
