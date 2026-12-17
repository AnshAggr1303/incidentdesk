import { NavLink } from 'react-router-dom';

export default function Nav() {
  return (
    <nav className="nav">
      <strong>IncidentDesk</strong>
      <NavLink to="/" end>
        Incidents
      </NavLink>
      <NavLink to="/oncall">On-call</NavLink>
      <NavLink to="/dashboard">Dashboard</NavLink>
    </nav>
  );
}
