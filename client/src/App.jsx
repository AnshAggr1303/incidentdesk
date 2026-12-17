import { Route, Routes } from 'react-router-dom';
import Nav from './components/Nav.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';
import IncidentList from './pages/IncidentList.jsx';
import OnCall from './pages/OnCall.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<IncidentList />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/oncall" element={<OnCall />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </main>
    </>
  );
}
