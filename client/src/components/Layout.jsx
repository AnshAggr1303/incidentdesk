import { useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import Sidebar from './Sidebar.jsx';

const SEVERITIES = ['critical', 'high', 'medium', 'low'];

export default function Layout() {
  const dashboard = useApi('/api/dashboard?days=7');
  const rotation = useApi('/api/rotation');
  const reloadDashboard = dashboard.reload;
  const reloadRotation = rotation.reload;

  // Pages call this after they change something, so the sidebar count and on-call card stay fresh.
  const refreshSidebar = useCallback(() => {
    reloadDashboard();
    reloadRotation();
  }, [reloadDashboard, reloadRotation]);

  const open = dashboard.data?.openBySeverity;
  const openCount = open ? SEVERITIES.reduce((sum, s) => sum + open[s], 0) : 0;

  return (
    <div className="app">
      <Sidebar openCount={openCount} rotation={rotation.data} />
      <main className="content">
        <Outlet context={{ refreshSidebar }} />
      </main>
    </div>
  );
}
