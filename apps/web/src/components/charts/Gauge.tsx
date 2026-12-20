interface GaugeProps {
  value: number;
  max?: number;
  label: string;
  bandLabel?: string;
}

/** Severity thresholds matching backend risk engine: <35 low, 35-64 medium, 65-84 high, >=85 critical */
export function getRiskBandColor(score: number): string {
  if (score >= 85) return "#F43F5E";
  if (score >= 65) return "#F59E0B";
  if (score >= 35) return "#FBBF24";
  return "#2DD4BF";
}

function dialPoint(fraction: number, radius: number) {
  const angle = Math.PI * (1 - fraction);
  return { x: 120 + radius * Math.cos(angle), y: 107 - radius * Math.sin(angle) };
}

export default function Gauge({ value, max = 100, label, bandLabel }: GaugeProps) {
  const score = Math.max(0, Math.min(max, value));
  const fraction = max > 0 ? score / max : 0;
  const tip = dialPoint(fraction, 88);
  const color = getRiskBandColor(score);
  return (
    <div className="risk-dial">
      <svg viewBox="0 0 240 129" role="img" aria-label={`${label}: ${score} / ${max} ${bandLabel ?? ""}`}>
        <path d="M32 107a88 88 0 0 1 176 0" fill="none" stroke="#253c40"/>
        <path d="M32 107a88 88 0 0 1 176 0" fill="none" stroke="#72f1e6" pathLength="100" strokeDasharray={`${fraction*100} 100`}/>
        {Array.from({ length: 81 }, (_, i) => {
          const outer = dialPoint(i/80, 99);
          const inner = dialPoint(i/80, i%8 === 0 ? 90 : 95);
          return <line key={i} x1={outer.x} y1={outer.y} x2={inner.x} y2={inner.y}
            stroke={i/80 <= fraction ? "#83f5e8" : "#426164"} strokeWidth={i%8 === 0 ? 1.3 : .8}/>;
        })}
        <circle cx={tip.x} cy={tip.y} r="5" fill="#56eee0" opacity=".22"/>
        <circle cx={tip.x} cy={tip.y} r="2.4" fill="#bcfff4"/>
        <text x="120" y="86" textAnchor="middle" fill="#f3fffc" fontSize="39" fontWeight="350">{score}</text>
        <text x="120" y="106" textAnchor="middle" fill={color} fontSize="11">{bandLabel}</text>
        <g fill="#9ab1b0" fontSize="9" textAnchor="middle"><text x="25" y="121">0</text><text x="215" y="121">{max}</text></g>
      </svg>
      <p>{label}</p>
    </div>
  );
}
