function formatValue(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default function LineChart({ data = [], color = '#22c55e', height = 180 }) {
  const list = Array.isArray(data) ? data : [];
  const values = list.map((item) => formatValue(item?.total));
  const max = Math.max(...values, 1);
  const width = 100;
  const points = values
    .map((value, index) => {
      const x = list.length <= 1 ? 0 : (index / (list.length - 1)) * width;
      const y = 100 - (value / max) * 100;
      return `${x},${y}`;
    })
    .join(' ');

  if (!list.length) {
    return <div className="chart-empty">Aucune donnee</div>;
  }

  return (
    <div className="chart-wrapper" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="chart-svg">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />
      </svg>
      <div className="chart-footer">
        <span>{list[0]?.date || '-'}</span>
        <span>{list[list.length - 1]?.date || '-'}</span>
      </div>
    </div>
  );
}
