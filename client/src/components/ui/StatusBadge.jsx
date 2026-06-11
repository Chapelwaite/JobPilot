import Badge from './Badge.jsx';
import { statusColor, prettyEnum } from '../../utils/statusColor.js';

function StatusBadge({ status }) {
  if (!status) return null;
  return <Badge color={statusColor(status)}>{prettyEnum(status)}</Badge>;
}

export default StatusBadge;
