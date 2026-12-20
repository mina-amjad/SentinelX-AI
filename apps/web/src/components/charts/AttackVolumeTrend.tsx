import { useState } from "react";
import type { TimelineBucket } from "./BarTimeline";

interface AttackVolumeTrendProps {
  data: TimelineBucket[];
  color?: string;
  ariaLabel?: string;
  caption?: string;
}

/**
 * SVG column chart showing total attack volume across time buckets.
 * Decorative axis labels; interactive hover/focus tooltip per bucket.
 * Uses the same buckets as BarTimeline (no new API call).
 */
export default function AttackVolumeTrend({
  data,
  color = "#2DD4BF",
  ariaLabel = "Attack volume trend (UTC)",
  caption,
}: AttackVolumeTrendProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const activeItem = activeIdx !== null ? data[activeIdx] : null;
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);

  const W = 300;
  const H = 96;
  const PAD = 4;
  const n = data.length;

  const points =
    n > 0
      ? data.map((d, i) => {
          const x = n === 1 ? W / 2 : PAD + (i / (n - 1)) * (W - 2 * PAD);
          const y = H - PAD - (d.value / max) * (H - 2 * PAD);
          return { x, y, d };
        })
      : [];

  return (
    <div className="relative">
      <div className="h-5 mb-1 flex items-center justify-between text-[11px]">
        {activeItem ? (
          <div className="inline-flex items-center gap-2 px-2 py-0.5 rounded bg-[#050B0F]/90 border border-[#2DD4BF]/40 text-[#F8FAFC] font-mono">
            <span className="text-[#2DD4BF]">{activeItem.rangeLabel || activeItem.label} UTC</span>
            <span aria-hidden="true">·</span>
            <span>{activeItem.value}</span>
          </div>
        ) : (
          <span className="text-[#64748B] font-mono">
            {total} {caption ?? "events"}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-24"
        role="img"
        aria-label={ariaLabel}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="attackVolumeFill" x1="0" x2="0" y1="0" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity=".94" />
            <stop offset="100%" stopColor={color} stopOpacity=".22" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={PAD}
            x2={W - PAD}
            y1={H - PAD - f * (H - 2 * PAD)}
            y2={H - PAD - f * (H - 2 * PAD)}
            stroke="#17292F"
            strokeWidth="0.5"
            strokeDasharray="2 3"
          />
        ))}

        {points.map((p, i) => {
          const isActive = activeIdx === i;
          const barWidth = Math.max(1, Math.min(9, W / Math.max(1,n) * .48));
          return (
            <g key={p.d.label + i}>
              <rect x={p.x - barWidth / 2} y={p.y} width={barWidth} height={Math.max(0,H-PAD-p.y)}
                fill={isActive ? "#b7fff5" : "url(#attackVolumeFill)"} />
              <line x1={p.x - barWidth/2} x2={p.x + barWidth/2} y1={p.y} y2={p.y}
                stroke={p.d.value > 0 ? "#c0fff1" : "#386361"} strokeWidth="1"/>
              <rect
                x={p.x - (W - 2 * PAD) / (2 * Math.max(1, n - 1))}
                y={0}
                width={(W - 2 * PAD) / Math.max(1, n - 1)}
                height={H}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${p.d.rangeLabel || p.d.label} UTC: ${p.d.value}`}
                onMouseEnter={() => setActiveIdx(i)}
                onMouseLeave={() => setActiveIdx((cur) => (cur === i ? null : cur))}
                onFocus={() => setActiveIdx(i)}
                onBlur={() => setActiveIdx((cur) => (cur === i ? null : cur))}
                className="focus:outline-none cursor-pointer"
              />
            </g>
          );
        })}
      </svg>

      <div className="flex justify-between text-[10px] text-[#94A3B8] mt-1 font-mono">
        <span>{data[0]?.label ?? ""}</span>
        <span>{data[Math.floor(n / 2)]?.label ?? ""}</span>
        <span>{data[n - 1]?.label ?? ""}</span>
      </div>

      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead>
          <tr>
            <th>Time (UTC)</th>
            <th>Events</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={`sr-${d.label}-${i}`}>
              <td>{d.rangeLabel || d.label}</td>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}