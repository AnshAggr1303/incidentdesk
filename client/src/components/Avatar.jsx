const COLORS = ['#0284c7', '#7c3aed', '#0d9488', '#d97706', '#db2777', '#6366f1'];

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// The colour comes from the name, so a person looks the same on every page.
function colorFor(name) {
  let hash = 0;
  for (const char of name) hash = (hash * 2 + char.charCodeAt(0)) % COLORS.length;
  return COLORS[hash];
}

export default function Avatar({ name, size = 24 }) {
  return (
    <span
      className="avatar"
      title={name}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        background: colorFor(name),
      }}
    >
      {initials(name)}
    </span>
  );
}
