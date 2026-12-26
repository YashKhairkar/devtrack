import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from "../constants/issueConstants.js";

export function CategoryBadge({ value }) {
  return (
    <span className={`badge badge-cat-${value}`}>
      {CATEGORY_LABELS[value] || value}
    </span>
  );
}

export function PriorityBadge({ value }) {
  return (
    <span className={`badge badge-pri-${value}`}>
      <span className={`badge-dot dot-${value}`} aria-hidden="true" />
      {PRIORITY_LABELS[value] || value}
    </span>
  );
}

export function StatusBadge({ value }) {
  return (
    <span className={`badge badge-status-${value}`}>
      {STATUS_LABELS[value] || value}
    </span>
  );
}
