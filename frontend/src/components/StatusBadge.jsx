import { STATUS_COLOR } from '../utils.js';

export default function StatusBadge({ status }) {
  const color = STATUS_COLOR[status] || 'secondary';
  return <span className={`badge rounded-pill text-bg-${color}`}>{status}</span>;
}
