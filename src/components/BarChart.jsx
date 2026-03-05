function toVal(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default function BarChart({ items = [] }) {
  const list = (Array.isArray(items) ? items : []).slice(0, 8);
  const max = Math.max(...list.map((item) => toVal(item?.total ?? item?.value)), 1);

  if (!list.length) return <div className="chart-empty">Aucune donnee</div>;

  return (
    <div className="bar-chart">
      {list.map((item, index) => {
        const value = toVal(item?.total ?? item?.value);
        const height = Math.max(8, Math.round((value / max) * 100));
        const label = item?.label || item?.nom || item?.entreprise__nom || `#${index + 1}`;
        return (
          <div key={`${label}-${index}`} className="bar-col">
            <div className="bar-val">{value}</div>
            <div className="bar-track">
              <div className="bar-fill" style={{ height: `${height}%` }} />
            </div>
            <div className="bar-label" title={label}>{label}</div>
          </div>
        );
      })}
    </div>
  );
}
