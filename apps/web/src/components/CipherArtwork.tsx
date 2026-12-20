// Nested ridges fan away from an offset whorl, like a print on a scanner.
const ridges = Array.from({ length: 29 }, (_, row) => {
  const radius = 5 + row * 4.05;
  const points = Array.from({ length: 141 }, (_, step) => {
    const angle = step / 140 * Math.PI * 2;
    const shape = 1 + .047 * Math.cos(angle * 3 + row * .045);
    const x = 210 + radius * shape * Math.cos(angle) + 10 * Math.sin(angle * 2) * (row/28);
    const y = 210 - row*.55 + radius * 1.26 * shape * Math.sin(angle);
    return (step ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
  });
  return points.join(" ") + "Z";
});

export default function CipherArtwork() {
  return (
    <svg viewBox="0 0 420 420" className="cipher-art" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="cipher-aura"><stop stopColor="#168f87" stopOpacity=".28"/><stop offset=".68" stopColor="#0d524f" stopOpacity=".18"/><stop offset="1" stopColor="#001416" stopOpacity="0"/></radialGradient>
        <linearGradient id="cipher-ink" x1="0" y1="0" x2="1" y2=".8"><stop stopColor="#498b90"/><stop offset=".36" stopColor="#baffed"/><stop offset=".6" stopColor="#51e4cd"/><stop offset="1" stopColor="#0f696c"/></linearGradient>
        <linearGradient id="cipher-beam"><stop stopColor="#7fffe7" stopOpacity="0"/><stop offset=".5" stopColor="#cbfff1"/><stop offset="1" stopColor="#7fffe7" stopOpacity="0"/></linearGradient>
      </defs>
      <circle cx="210" cy="210" r="207" fill="url(#cipher-aura)"/>
      <g fill="none" stroke="#417575" opacity=".7">
        <circle cx="210" cy="210" r="173" strokeDasharray="1 5"/>
        <circle cx="210" cy="210" r="178" strokeWidth=".65" strokeDasharray="79 18 3 87"/>
        <path d="M15 210h32m326 0h32M210 15v30m0 329v32" />
      </g>
      <g transform="rotate(-14 210 210)" fill="none" stroke="url(#cipher-ink)" strokeWidth="1.8" strokeLinecap="round">
        {ridges.map((d,i)=><path key={i} d={d} pathLength="100" strokeDasharray={i%4===0?"37 2 40 1.5 18 1.5":"77 1.6 20 1.4"} strokeDashoffset={i*.72}/>)}
      </g>
      <path d="M60 112V83h29m242 0h29v29m0 196v29h-29M89 337H60v-29" fill="none" stroke="#7becca" strokeWidth="1.4"/>
      <g className="cipher-scan"><path d="M53 204h314" stroke="url(#cipher-beam)" strokeWidth="8" opacity=".12"/><path d="M40 204h340" stroke="url(#cipher-beam)" strokeWidth="1.8"/></g>
    </svg>
  );
}
