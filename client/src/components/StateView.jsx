// Shows loading, error (with retry) or empty text; otherwise renders its children.
export default function StateView({ loading, error, isEmpty, emptyText, onRetry, children }) {
  if (loading) return <div className="state">Loading…</div>;
  if (error) {
    return (
      <div className="state state-error" role="alert">
        <p>{error}</p>
        {onRetry && (
          <button className="btn" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }
  if (isEmpty) return <div className="state">{emptyText}</div>;
  return children;
}
