const PALETTES = [
  ["#5eead4", "#0f766e"],
  ["#818cf8", "#4338ca"],
  ["#7dd3fc", "#0369a1"],
  ["#f0abfc", "#a21caf"],
  ["#fcd34d", "#b45309"],
  ["#fda4af", "#be123c"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0][0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const [a, b] = PALETTES[hash(name) % PALETTES.length];
  return (
    <span
      className="avatar"
      aria-hidden
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(135deg, ${a}, ${b})`,
      }}
    >
      {initials(name)}
    </span>
  );
}
