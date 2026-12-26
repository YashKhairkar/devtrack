import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from "../constants/issueConstants.js";
import { computePercent, formatShortDate } from "../utils/formatters.js";
import { EmptyState } from "./EmptyState.jsx";
import { PlusIcon } from "./Icons.jsx";
import { CategoryBadge, PriorityBadge, StatusBadge } from "./StatusBadge.jsx";

function BreakdownPanel({ title, items, counts, total }) {
  return (
    <section className="panel" aria-label={title}>
      <div className="panel-header">
        <h2 className="panel-title">{title}</h2>
      </div>
      <div className="bar-list">
        {items.map((item) => {
          const count = counts?.[item.value] ?? 0;
          const pct = computePercent(count, total);
          return (
            <div key={item.value} className="bar-row">
              <div className="bar-row-top">
                <span className="bar-row-label">{item.label}</span>
                <span className="bar-row-value">
                  {count} ({pct}%)
                </span>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-label={`${item.label}: ${count} of ${total} (${pct}%)`}
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`progress-fill bar-fill-${item.value}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function DashboardView({
  stats,
  issues,
  loadingIssues,
  issuesError,
  onRetryIssues,
  hasActiveFilters,
  loadingStats,
  statsError,
  onRetryStats,
  onNavigate,
  onSelectIssue,
  onNewIssue,
}) {
  if (loadingStats && !stats) {
    return (
      <div className="loading-state" role="status" aria-busy="true">
        <span className="spinner" aria-hidden="true" />
        <span>Loading live dashboard statistics...</span>
      </div>
    );
  }

  if (statsError && !stats) {
    return (
      <EmptyState
        title="Unable to load statistics"
        description={statsError}
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={onRetryStats}
          >
            Retry
          </button>
        }
      />
    );
  }

  if (!stats) return null;

  const inProgressCount = stats.byStatus?.in_progress ?? 0;
  const inReviewCount = stats.byStatus?.in_review ?? 0;
  const doneCount = stats.byStatus?.done ?? 0;
  const previewIssues = issues.slice(0, 5);

  return (
    <>
      {statsError && (
        <div className="banner banner-error" role="alert">
          <span className="banner-message">{statsError}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onRetryStats}
          >
            Retry
          </button>
        </div>
      )}

      <section className="kpi-grid" aria-label="Key issue metrics">
        <article className="kpi-card">
          <span className="kpi-label">Total Issues</span>
          <span className="kpi-value">{stats.total}</span>
          <span className="kpi-sub">
            {stats.byStatus?.todo ?? 0} to do · {inReviewCount} in review
          </span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">In Progress</span>
          <span className="kpi-value">{inProgressCount}</span>
          <span className="kpi-sub">
            {computePercent(inProgressCount, stats.total)}% of workspace
          </span>
        </article>

        <article className="kpi-card">
          <span className="kpi-label">Completed</span>
          <span className="kpi-value">{stats.completionRate}%</span>
          <span className="kpi-sub">
            {doneCount} of {stats.total} resolved
          </span>
          <div className="progress-track" aria-hidden="true">
            <div
              className="progress-fill bar-fill-done"
              style={{ width: `${stats.completionRate}%` }}
            />
          </div>
        </article>

        <article
          className={`kpi-card ${stats.openCritical > 0 ? "kpi-card-alert" : ""}`}
        >
          <span className="kpi-label">Open Critical</span>
          <span className="kpi-value">{stats.openCritical}</span>
          <span className="kpi-sub">
            {stats.openCritical === 0
              ? "No unresolved critical issues"
              : "Critical priority, not yet done"}
          </span>
        </article>
      </section>

      <div className="dashboard-panels">
        <BreakdownPanel
          title="By Status"
          items={ISSUE_STATUSES}
          counts={stats.byStatus}
          total={stats.total}
        />
        <BreakdownPanel
          title="By Category"
          items={ISSUE_CATEGORIES}
          counts={stats.byCategory}
          total={stats.total}
        />
        <BreakdownPanel
          title="By Priority"
          items={[...ISSUE_PRIORITIES].reverse()}
          counts={stats.byPriority}
          total={stats.total}
        />
      </div>

      {stats.total === 0 ? (
        <EmptyState
          title="No issues in your workspace yet"
          description="Create your first bug report, feature request, or development task to populate live metrics and start tracking progress."
          actions={
            <button
              type="button"
              className="btn btn-primary"
              onClick={onNewIssue}
            >
              <PlusIcon />
              <span>Create first issue</span>
            </button>
          }
        />
      ) : (
        <section className="panel" aria-label="Workspace issue preview">
          <div className="panel-header">
            <h2 className="panel-title">
              {hasActiveFilters ? "Matching Issues" : "Recent Issues"}
            </h2>
            <div className="topbar-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate("board")}
              >
                Open board
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigate("list")}
              >
                View all
              </button>
            </div>
          </div>

          {issuesError ? (
            <div className="banner banner-error" role="alert">
              <span className="banner-message">{issuesError}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onRetryIssues}>
                Retry
              </button>
            </div>
          ) : loadingIssues && previewIssues.length === 0 ? (
            <p className="topbar-desc" role="status">Loading issues...</p>
          ) : previewIssues.length === 0 ? (
            <p className="topbar-desc">
              No issues match your current filters. Clear filters in the Board
              or List view to see all items.
            </p>
          ) : (
            <div className="recent-list">
              {previewIssues.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  className="recent-row"
                  onClick={() => onSelectIssue(issue)}
                >
                  <div className="recent-main">
                    <span className="recent-title">{issue.title}</span>
                    <div className="recent-meta">
                      <CategoryBadge value={issue.category} />
                      <PriorityBadge value={issue.priority} />
                      <StatusBadge value={issue.status} />
                    </div>
                  </div>
                  <span className="recent-date">
                    {formatShortDate(issue.updatedAt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
