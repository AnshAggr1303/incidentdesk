import { Route, Routes } from 'react-router-dom';
import Nav from './components/Nav.jsx';
import IncidentDetail from './pages/IncidentDetail.jsx';
import IncidentList from './pages/IncidentList.jsx';
import Placeholder from './pages/Placeholder.jsx';

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<IncidentList />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="/oncall" element={<Placeholder title="On-call" />} />
          <Route path="/dashboard" element={<Placeholder title="Dashboard" />} />
        </Routes>
      </main>
    </>
  );
}
