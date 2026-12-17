// kind "severity" gets a dot; kind "status" is a plain rounded label.
export default function Pill({ kind, value }) {
  const label = value.charAt(0).toUpperCase() + value.slice(1);
  return (
    <span className={`pill pill-${kind} ${kind}-${value}`}>
      {kind === 'severity' && <span className="dot" />}
      {label}
    </span>
  );
}
