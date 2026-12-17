import { useOutletContext } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import StateView from '../components/StateView.jsx';
import AddUserForm from '../components/AddUserForm.jsx';
import RotationForm from '../components/RotationForm.jsx';
import OnCallHero from '../components/OnCallHero.jsx';

export default function OnCall() {
  const { refreshSidebar } = useOutletContext();
  const rotation = useApi('/api/rotation');
  const users = useApi('/api/users?limit=100');

  // The server answers 404 until a rotation exists; that's an empty state, not a failure.
  const noRotation = rotation.status === 404;
  const rotationError = noRotation ? null : rotation.error;
  const data = rotation.data;

  function afterSave() {
    rotation.reload();
    refreshSidebar();
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>On-call</h1>
          <p className="page-sub">
            New incidents go to whoever is on call now. Unacknowledged ones move to the next person.
          </p>
        </div>
      </header>

      <StateView
        loading={rotation.loading && !data}
        error={rotationError}
        isEmpty={noRotation}
        emptyText="No rotation yet. Add users, then create one below."
        onRetry={rotation.reload}
      >
        {data && <OnCallHero rotation={data} />}
      </StateView>

      <div className="oncall-grid">
        <StateView
          loading={(users.loading && !users.data) || (rotation.loading && !data)}
          error={users.error}
          isEmpty={users.data?.data.length === 0}
          emptyText="Add a user first."
          onRetry={users.reload}
        >
          {users.data && (
            <RotationForm
              key={data?.updatedAt ?? 'new'}
              rotation={data}
              users={users.data.data}
              onSaved={afterSave}
            />
          )}
        </StateView>
        <section className="card area-add" aria-label="Add person">
          <h2>Add a person</h2>
          <AddUserForm onAdded={users.reload} />
        </section>
      </div>
    </>
  );
}
