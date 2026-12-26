import { useEffect } from "react";
import { ISSUE_STATUSES } from "../constants/issueConstants.js";
import { formatDateTime, formatShortId } from "../utils/formatters.js";
import { CloseIcon, EditIcon, TrashIcon } from "./Icons.jsx";
import { CategoryBadge, PriorityBadge, StatusBadge } from "./StatusBadge.jsx";

export function IssueDetailModal({
  issue,
  isBusy,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-detail-title"
      >
        <header className="modal-header">
          <div>
            <span className="issue-id">{formatShortId(issue.id)}</span>
            <h2 id="issue-detail-title" className="modal-title">
              {issue.title}
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close issue details"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="modal-body">
          <div className="detail-badges">
            <CategoryBadge value={issue.category} />
            <PriorityBadge value={issue.priority} />
            <StatusBadge value={issue.status} />
          </div>

          <div className="form-field">
            <span className="detail-meta-label">Description</span>
            <p
              className={`detail-description ${!issue.description ? "detail-description-empty" : ""}`}
            >
              {issue.description || "No description provided."}
            </p>
          </div>

          <div className="detail-meta-grid">
            <div className="detail-meta-item">
              <label htmlFor="detail-status-select" className="detail-meta-label">
                Change status
              </label>
              <select
                id="detail-status-select"
                className="select"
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
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">Issue ID</span>
              <span className="detail-meta-value issue-id">{issue.id}</span>
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">Created</span>
              <span className="detail-meta-value">
                {formatDateTime(issue.createdAt)}
              </span>
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">Last updated</span>
              <span className="detail-meta-value">
                {formatDateTime(issue.updatedAt)}
              </span>
            </div>
          </div>
        </div>

        <footer className="modal-footer modal-footer-split">
          <button
            type="button"
            className="btn btn-danger-ghost"
            onClick={() => onDelete(issue)}
            disabled={isBusy}
          >
            <TrashIcon />
            <span>Delete</span>
          </button>
          <div className="modal-footer-group">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onEdit(issue)}
              disabled={isBusy}
            >
              <EditIcon />
              <span>Edit Issue</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
