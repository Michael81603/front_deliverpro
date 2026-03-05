export default function LoadingOverlay({ open, label }) {
  return (
    <div id="appLoading" className={open ? 'open' : ''}>
      <div className="loading-card">
        <div className="loading-spinner" />
        <div className="loading-text">{label}</div>
      </div>
    </div>
  );
}
