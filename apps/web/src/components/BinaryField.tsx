import type { CSSProperties } from "react";
import "./binary-field.css";

const columns = Array.from({ length: 64 }, (_, i) => ({
  left: (i * 41 + 2) % 100,
  top: (i * 23 + 8) % 92 - 10,
  length: 9 + (i * 7) % 19,
  speed: 7 + (i * 3) % 11,
}));

const sparseColumns = columns.slice(0, 25);

export default function BinaryField({ dense = false }: { dense?: boolean }) {
  return <div className="binary-field" aria-hidden="true" dir="ltr">
    {(dense ? columns : sparseColumns).map(({ left, top, length, speed }, i) => (
      <span key={i} style={{
        left: left + "%", top: top + "%", animationDuration: speed + "s",
        animationDelay: -i * 2.3 + "s", "--ink": 0.32 + (i % 4) * 0.10,
      } as CSSProperties}>
        {Array.from({ length }, (_, j) => ((i + j * 7 + Math.floor(j / 5)) % 2)).join("")}
      </span>
    ))}
  </div>;
}
