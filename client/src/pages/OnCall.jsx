import { useApi } from '../hooks/useApi.js';
import StateView from '../components/StateView.jsx';
import AddUserForm from '../components/AddUserForm.jsx';
import RotationForm from '../components/RotationForm.jsx';

export default function OnCall() {
  const rotation = useApi('/api/rotation');
  const users = useApi('/api/users?limit=100');

  // The server answers 404 until a rotation exists; that's an empty state, not a failure.
  const noRotation = rotation.status === 404;
  const rotationError = noRotation ? null : rotation.error;
  const data = rotation.data;

  return (
    <section>
      <h1>On-call</h1>
      <StateView
        loading={rotation.loading && !data}
        error={rotationError}
        isEmpty={noRotation}
        emptyText="No rotation yet. Add users, then create one below."
        onRetry={rotation.reload}
      >
        {data && (
          <>
            <p>
              On call now:{' '}
              <strong>{data.onCallNow?.name ?? 'nobody (rotation not started)'}</strong>
            </p>
            <p className="meta">
              Shift: {data.shiftHours}h · Escalates after {data.escalationMinutes} min · Starts{' '}
              {new Date(data.startsAt).toLocaleString()}
            </p>
            <ol>
              {data.members.map((m) => (
                <li key={m._id}>
                  {m.name} ({m.email})
                </li>
              ))}
            </ol>
          </>
        )}
      </StateView>

      <h2>Add user</h2>
      <AddUserForm onAdded={users.reload} />

      <h2>Edit rotation</h2>
      <StateView
        loading={users.loading && !users.data}
        error={users.error}
        isEmpty={users.data?.data.length === 0}
        emptyText="Add a user first."
        onRetry={users.reload}
      >
        {users.data && !rotation.loading && (
          <RotationForm
            key={data?.updatedAt ?? 'new'}
            rotation={data}
            users={users.data.data}
            onSaved={rotation.reload}
          />
        )}
      </StateView>
    </section>
  );
}
