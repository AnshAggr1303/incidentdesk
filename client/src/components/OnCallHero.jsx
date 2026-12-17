import Avatar from './Avatar.jsx';
import { formatClock, nextUp, shiftEnds } from '../lib/rotation.js';

const day = (date) =>
  new Date(date).toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

// The dark "on call now" card and the escalation policy card beside it.
export default function OnCallHero({ rotation }) {
  const person = rotation.onCallNow;
  const ends = shiftEnds(rotation);
  const next = nextUp(rotation);
  return (
    <div className="oncall-top">
      <section className="hero" aria-label="On call now">
        {person ? (
          <>
            <Avatar name={person.name} size={56} />
            <div className="grow">
              <div className="eyebrow">On call now</div>
              <div className="hero-name">{person.name}</div>
              <div className="hero-sub">{person.email}</div>
            </div>
            <div className="hero-facts">
              <div>
                <div className="eyebrow">Shift ends</div>
                <div className="hero-value mono">{ends ? formatClock(ends) : '—'}</div>
              </div>
              <div>
                <div className="eyebrow">Next up</div>
                <div className="hero-value">{next?.name ?? '—'}</div>
              </div>
            </div>
          </>
        ) : (
          <div>
            <div className="eyebrow">On call now</div>
            <div className="hero-name">Nobody (rotation has not started)</div>
          </div>
        )}
      </section>
      <section className="card" aria-label="Escalation policy">
        <h2>Escalation policy</h2>
        <p className="policy">
          If an incident is still <b>triggered</b> <b>{rotation.escalationMinutes} min</b> after
          it’s assigned, it moves to the next person in the rotation.
        </p>
        <div className="subtle">
          Shift: <b>{rotation.shiftHours} h</b> · Started: <b>{day(rotation.startsAt)}</b>
        </div>
      </section>
    </div>
  );
}
