// Scores over time (oldest to newest), drawn as a plain ink line with dots.
const W = 600;
const H = 120;
const PAD = 8;

const TrendChart = ({ scores }) => {
  if (scores.length < 2) return null;
  const step = (W - PAD * 2) / (scores.length - 1);
  const y = (s) => H - PAD - ((H - PAD * 2) * s) / 100;
  const points = scores.map((s, i) => [PAD + i * step, y(s)]);
  const line = points.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ display: "block", width: "100%", height: "auto" }} aria-hidden="true">
      {[25, 50, 75].map((v) => (
        <line key={v} x1="0" x2={W} y1={y(v)} y2={y(v)} stroke="var(--rule)" strokeDasharray="3 5" />
      ))}
      <path d={line} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
      {points.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r="4" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
      ))}
    </svg>
  );
};

export default TrendChart;
