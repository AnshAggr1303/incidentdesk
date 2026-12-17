// Shows loading, error (with retry) or empty text; otherwise renders its children.
export default function StateView({ loading, error, isEmpty, emptyText, onRetry, children }) {
  if (loading) return <p className="state">Loading…</p>;
  if (error) {
    return (
      <div className="state state-error" role="alert">
        <p>{error}</p>
        {onRetry && <button onClick={onRetry}>Retry</button>}
      </div>
    );
  }
  if (isEmpty) return <p className="state">{emptyText}</p>;
  return children;
}
