export default function ToastList({ toasts }) {
  return (
    <div id="toast">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast-item toast-${toast.type}`}>
          <div className="toast-icon">
            <i className={`fa-solid ${toast.type === 'success' ? 'fa-circle-check' : 'fa-circle-xmark'} ui-fa`} />
          </div>
          <div className="toast-text">{toast.message}</div>
        </div>
      ))}
    </div>
  );
}
