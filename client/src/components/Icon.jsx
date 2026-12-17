const PATHS = {
  logo: ['M3 12h4l3-8 4 16 3-8h4'],
  incidents: ['M12 3 2 20h20L12 3z', 'M12 10v4M12 17h.01'],
  oncall: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6'],
  dashboard: ['M4 20V10M10 20V4M16 20v-7M22 20H2'],
  bolt: ['M13 2 4 14h7l-1 8 9-12h-7l1-8z'],
  back: ['M15 18l-6-6 6-6'],
  check: ['M5 12l5 5L20 7'],
  alert: ['M12 8v5M12 16h.01'],
  person: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M5 21c1-4 4-6 7-6s6 2 7 6'],
  up: ['M12 19V5M5 12l7-7 7 7'],
};

export default function Icon({ name, size = 16, width = 2 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
