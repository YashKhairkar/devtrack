import { useMemo, useState } from "react";
import { ISSUE_STATUSES } from "../constants/issueConstants.js";
import { EmptyState } from "./EmptyState.jsx";
import { PlusIcon } from "./Icons.jsx";
import { IssueCard } from "./IssueCard.jsx";

export function KanbanBoard({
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
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  const grouped = useMemo(() => {
    const map = Object.fromEntries(
      ISSUE_STATUSES.map((col) => [col.value, []])
    );
    for (const issue of issues) {
      if (map[issue.status]) {
        map[issue.status].push(issue);
      }
    }
    return map;
  }, [issues]);

  function handleDragStart(event, issue) {
    setDraggingId(issue.id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", issue.id);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverStatus(null);
  }

  function handleDragOver(event, status) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  }

  function handleDragLeave(event, status) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      if (dragOverStatus === status) {
        setDragOverStatus(null);
      }
    }
  }

  function handleDrop(event, targetStatus) {
    event.preventDefault();
    const issueId = event.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    setDragOverStatus(null);

    if (!issueId) return;
    const draggedIssue = issues.find((item) => item.id === issueId);
    if (draggedIssue && draggedIssue.status !== targetStatus) {
      onStatusChange(draggedIssue, targetStatus);
    }
  }

  if (loading && issues.length === 0) {
    return (
      <div className="loading-state" role="status" aria-busy="true">
        <span className="spinner" aria-hidden="true" />
        <span>Loading Kanban board...</span>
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
        title={
          hasActiveFilters ? "No matching issues" : "Your Kanban board is empty"
        }
        description={
          hasActiveFilters
            ? "Adjust or clear your search and filters to display issues across columns."
            : "Create an issue to begin organizing bugs, feature requests, and tasks across workflow stages."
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
    <section
      className="kanban-grid"
      aria-label="Kanban board"
      aria-busy={loading}
    >
      {ISSUE_STATUSES.map((column) => {
        const columnIssues = grouped[column.value] || [];
        const isOver = dragOverStatus === column.value;

        return (
          <section
            key={column.value}
            className={`kanban-column ${isOver ? "drag-over" : ""}`}
            aria-label={`${column.label} column, ${columnIssues.length} issues`}
            onDragOver={(event) => handleDragOver(event, column.value)}
            onDragLeave={(event) => handleDragLeave(event, column.value)}
            onDrop={(event) => handleDrop(event, column.value)}
          >
            <header className="kanban-col-header">
              <div className="kanban-col-title-wrap">
                <span
                  className={`status-indicator ind-${column.value}`}
                  aria-hidden="true"
                />
                <h2 className="kanban-col-title">{column.label}</h2>
              </div>
              <span className="kanban-col-count">{columnIssues.length}</span>
            </header>

            <div className="kanban-cards">
              {columnIssues.length === 0 ? (
                <div className="kanban-empty">
                  Drop an issue here to move it to {column.label}.
                </div>
              ) : (
                columnIssues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    isDragging={draggingId === issue.id}
                    isBusy={mutatingId === issue.id}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onOpenDetail={onOpenDetail}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onStatusChange={onStatusChange}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </section>
  );
}
