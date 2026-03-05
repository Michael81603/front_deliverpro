export default function StatCard({ color, icon, label, value, sub }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className={`stat-icon ${color}`}>
        <i className={`fa-solid ${icon} ui-fa`} />
      </div>
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${color}`}>{value}</div>
      {sub ? <div className="stat-change">{sub}</div> : null}
    </div>
  );
}
