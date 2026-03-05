import { normalizeStatus, statusBadgeClass } from '../api';

export default function StatusBadge({ status }) {
  const normalized = normalizeStatus(status);
  return <span className={`badge ${statusBadgeClass(normalized)}`}>{normalized}</span>;
}
