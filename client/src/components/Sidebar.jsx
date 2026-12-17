import { Link, useLocation } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { formatClock, shiftEnds } from '../lib/rotation.js';

function NavItem({ to, icon, active, children }) {
  return (
    <Link to={to} className={active ? 'nav-item active' : 'nav-item'}>
      <Icon name={icon} size={18} />
      {children}
    </Link>
  );
}

function OnCallCard({ rotation }) {
  const person = rotation?.onCallNow;
  const ends = rotation && shiftEnds(rotation);
  return (
    <div className="oncall-mini">
      <div className="eyebrow">On call now</div>
      {person ? (
        <div className="person">
          <Avatar name={person.name} size={32} />
          <div>
            <div className="person-name">{person.name}</div>
            <div className="person-sub">{ends ? `Shift ends ${formatClock(ends)}` : ''}</div>
          </div>
        </div>
      ) : (
        <div className="person-sub">Nobody on call</div>
      )}
    </div>
  );
}

function UserCard() {
  const { user, logout } = useAuth();
  return (
    <div className="user-card">
      <span className="person">
        <Avatar name={user.name} size={28} />
        <span className="person-name">{user.name}</span>
      </span>
      <button className="btn-link" onClick={logout}>
        Log out
      </button>
    </div>
  );
}

export default function Sidebar({ openCount, rotation }) {
  const { pathname } = useLocation();
  const onIncidents = pathname === '/' || pathname.startsWith('/incidents');
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">
          <Icon name="logo" width={2.4} />
        </span>
        IncidentDesk
      </div>
      <nav className="nav" aria-label="Main">
        <NavItem to="/" icon="incidents" active={onIncidents}>
          Incidents
          {openCount > 0 && <span className="nav-count">{openCount}</span>}
        </NavItem>
        <NavItem to="/oncall" icon="oncall" active={pathname === '/oncall'}>
          On-call
        </NavItem>
        <NavItem to="/dashboard" icon="dashboard" active={pathname === '/dashboard'}>
          Dashboard
        </NavItem>
      </nav>
      <OnCallCard rotation={rotation} />
      <UserCard />
    </aside>
  );
}
