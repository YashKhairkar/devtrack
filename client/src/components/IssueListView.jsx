import { ISSUE_STATUSES } from "../constants/issueConstants.js";
import { formatShortDate, formatShortId } from "../utils/formatters.js";
import { EmptyState } from "./EmptyState.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "./Icons.jsx";
import { CategoryBadge, PriorityBadge } from "./StatusBadge.jsx";

export function IssueListView({
  issues,
  loading,
  error,
  hasActiveFilters,
  mutatingId,
  onRetry,
  onClearFilters,
  onNewIssue,
  onOpenDetail,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  if (loading && issues.length === 0) {
    return (
      <div className="loading-state" role="status" aria-busy="true">
        <span className="spinner" aria-hidden="true" />
        <span>Loading issues...</span>
      </div>
    );
  }

  if (error && issues.length === 0) {
    return (
      <EmptyState
        title="Unable to load issues"
        description={error}
        actions={
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Retry
          </button>
        }
      />
    );
  }

  if (issues.length === 0) {
    return (
      <EmptyState
        title={hasActiveFilters ? "No matching issues" : "No issues created yet"}
        description={
          hasActiveFilters
            ? "No issues matched your active search and filter criteria."
            : "Start by adding your first bug, feature request, or development task."
        }
        actions={
          hasActiveFilters ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClearFilters}
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onNewIssue}
            >
              <PlusIcon />
              <span>Create issue</span>
            </button>
          )
        }
      />
    );
  }

  return (
    <>
      <section
        className="table-card desktop-table-wrap"
        aria-label="Issue list table"
        aria-busy={loading}
      >
        <div className="table-scroll">
          <table className="issue-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Issue</th>
                <th scope="col">Category</th>
                <th scope="col">Priority</th>
                <th scope="col">Status</th>
                <th scope="col">Updated</th>
                <th scope="col" className="actions-cell">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {issues.map((issue) => {
                const isBusy = mutatingId === issue.id;
                const selectId = `list-status-${issue.id}`;
                return (
                  <tr key={issue.id}>
                    <td>
                      <span className="issue-id">{formatShortId(issue.id)}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="list-title-btn"
                        onClick={() => onOpenDetail(issue)}
                      >
                        {issue.title}
                      </button>
                      {issue.description && (
                        <p className="list-desc-preview">{issue.description}</p>
                      )}
                    </td>
                    <td>
                      <CategoryBadge value={issue.category} />
                    </td>
                    <td>
                      <PriorityBadge value={issue.priority} />
                    </td>
                    <td>
                      <label htmlFor={selectId} className="sr-only">
                        Status for &quot;{issue.title}&quot;
                      </label>
                      <select
                        id={selectId}
                        className="select list-status-select"
                        value={issue.status}
                        disabled={isBusy}
                        onChange={(event) =>
                          onStatusChange(issue, event.target.value)
                        }
                      >
                        {ISSUE_STATUSES.map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="date-cell">
                      {formatShortDate(issue.updatedAt)}
                    </td>
                    <td className="actions-cell">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => onEdit(issue)}
                          aria-label={`Edit "${issue.title}"`}
                          title="Edit"
                          disabled={isBusy}
                        >
                          <EditIcon />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost btn-icon"
                          onClick={() => onDelete(issue)}
                          aria-label={`Delete "${issue.title}"`}
                          title="Delete"
                          disabled={isBusy}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section
        className="mobile-issue-list"
        aria-label="Issue list"
        aria-busy={loading}
      >
        {issues.map((issue) => {
          const isBusy = mutatingId === issue.id;
          const selectId = `mobile-status-${issue.id}`;
          return (
            <article key={issue.id} className="mobile-issue-card">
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
                <span className="recent-date">
                  Updated {formatShortDate(issue.updatedAt)}
                </span>
              </div>

              <div className="mobile-issue-footer">
                <label htmlFor={selectId} className="sr-only">
                  Status for &quot;{issue.title}&quot;
                </label>
                <select
                  id={selectId}
                  className="select card-status-select"
                  value={issue.status}
                  disabled={isBusy}
                  onChange={(event) =>
                    onStatusChange(issue, event.target.value)
                  }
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
                    className="btn btn-secondary btn-sm"
                    onClick={() => onEdit(issue)}
                    disabled={isBusy}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-sm"
                    onClick={() => onDelete(issue)}
                    disabled={isBusy}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}
