import { ISSUE_STATUSES } from "../constants/issueConstants.js";
import { formatShortId } from "../utils/formatters.js";
import { EditIcon, TrashIcon } from "./Icons.jsx";
import { CategoryBadge, PriorityBadge } from "./StatusBadge.jsx";

export function IssueCard({
  issue,
  isDragging,
  isBusy,
  onDragStart,
  onDragEnd,
  onOpenDetail,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  const selectId = `kanban-status-${issue.id}`;

  return (
    <article
      className={`issue-card ${isDragging ? "dragging" : ""}`}
      draggable={!isBusy}
      onDragStart={(event) => onDragStart(event, issue)}
      onDragEnd={onDragEnd}
    >
      <div className="issue-card-top">
        <span className="issue-id">{formatShortId(issue.id)}</span>
        <PriorityBadge value={issue.priority} />
      </div>

      <button
        type="button"
        className="issue-card-title"
        onClick={() => onOpenDetail(issue)}
      >
        {issue.title}
      </button>

      <div className="issue-card-badges">
        <CategoryBadge value={issue.category} />
      </div>

      <div className="issue-card-footer">
        <label htmlFor={selectId} className="sr-only">
          Move &quot;{issue.title}&quot; to status
        </label>
        <select
          id={selectId}
          className="select card-status-select"
          value={issue.status}
          disabled={isBusy}
          onChange={(event) => onStatusChange(issue, event.target.value)}
        >
          {ISSUE_STATUSES.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <div className="card-actions">
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => onEdit(issue)}
            aria-label={`Edit "${issue.title}"`}
            title="Edit issue"
            disabled={isBusy}
          >
            <EditIcon />
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-icon"
            onClick={() => onDelete(issue)}
            aria-label={`Delete "${issue.title}"`}
            title="Delete issue"
            disabled={isBusy}
          >
            <TrashIcon />
          </button>
        </div>
      </div>
    </article>
  );
}
