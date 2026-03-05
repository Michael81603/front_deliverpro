function toNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default function DonutChart({ revenue = 0, expense = 0 }) {
  const r = Math.max(0, toNum(revenue));
  const d = Math.max(0, toNum(expense));
  const total = r + d;
  const percent = total > 0 ? (r / total) * 100 : 50;
  const angle = (percent / 100) * 360;
  const gradient = `conic-gradient(#22c55e 0deg ${angle}deg, #ef4444 ${angle}deg 360deg)`;

  return (
    <div className="donut-wrap">
      <div className="donut-ring" style={{ background: gradient }}>
        <div className="donut-center">
          <div className="donut-value">{total > 0 ? `${percent.toFixed(0)}%` : '-'}</div>
          <div className="small-text">Revenus</div>
        </div>
      </div>
      <div className="donut-legend">
        <span className="legend-green">Revenus</span>
        <span className="legend-red">Depenses</span>
      </div>
    </div>
  );
}
