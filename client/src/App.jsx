import { useState } from "react";
import { ConfirmDialog } from "./components/ConfirmDialog.jsx";
import { DashboardView } from "./components/DashboardView.jsx";
import { FilterBar } from "./components/FilterBar.jsx";
import { IssueDetailModal } from "./components/IssueDetailModal.jsx";
import { IssueFormModal } from "./components/IssueFormModal.jsx";
import { IssueListView } from "./components/IssueListView.jsx";
import { KanbanBoard } from "./components/KanbanBoard.jsx";
import { Layout } from "./components/Layout.jsx";
import { Toast } from "./components/Toast.jsx";
import { useIssuesWorkspace } from "./hooks/useIssuesWorkspace.js";

function App() {
  const [activeView, setActiveView] = useState("dashboard");
  const [formState, setFormState] = useState({ open: false, issue: null });
  const [detailIssue, setDetailIssue] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const workspace = useIssuesWorkspace();

  const liveDetailIssue = detailIssue
    ? workspace.issues.find((item) => item.id === detailIssue.id) || detailIssue
    : null;

  function openCreateModal() {
    setFormState({ open: true, issue: null });
  }

  function openEditModal(issue) {
    setDetailIssue(null);
    setFormState({ open: true, issue });
  }

  function closeFormModal() {
    setFormState({ open: false, issue: null });
  }

  async function handleFormSubmit(payload) {
    if (formState.issue) {
      await workspace.updateIssue(formState.issue.id, payload);
    } else {
      await workspace.createIssue(payload);
    }
  }

  async function handleStatusChange(issue, nextStatus) {
    const updated = await workspace.moveIssueStatus(issue, nextStatus);
    if (updated && detailIssue?.id === updated.id) {
      setDetailIssue(updated);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    try {
      await workspace.removeIssue(deleteTarget);
      if (detailIssue?.id === deleteTarget.id) {
        setDetailIssue(null);
      }
      setDeleteTarget(null);
    } catch {
      // Error toast is already displayed by useIssuesWorkspace.
    }
  }

  const showFilterBar = activeView === "board" || activeView === "list";

  return (
    <Layout
      activeView={activeView}
      onSelectView={setActiveView}
      onNewIssue={openCreateModal}
      totalCount={workspace.stats?.total}
      health={workspace.health}
      onRetryHealth={workspace.refreshAll}
    >
      {showFilterBar && workspace.issuesError && workspace.issues.length > 0 && (
        <div className="banner banner-error" role="alert">
          <span className="banner-message">{workspace.issuesError}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => workspace.loadIssues()}
          >
            Retry
          </button>
        </div>
      )}

      {showFilterBar && (
        <FilterBar
          filters={workspace.filters}
          hasActiveFilters={workspace.hasActiveFilters}
          resultCount={workspace.issues.length}
          loading={workspace.loadingIssues}
          onChangeFilter={workspace.updateFilter}
          onToggleOrder={workspace.toggleSortOrder}
          onClearFilters={workspace.clearFilters}
        />
      )}

      {activeView === "dashboard" && (
        <DashboardView
          stats={workspace.stats}
          issues={workspace.issues}
          loadingIssues={workspace.loadingIssues}
          issuesError={workspace.issuesError}
          onRetryIssues={() => workspace.loadIssues()}
          hasActiveFilters={workspace.hasActiveFilters}
          loadingStats={workspace.loadingStats}
          statsError={workspace.statsError}
          onRetryStats={() => workspace.loadStats()}
          onNavigate={setActiveView}
          onSelectIssue={setDetailIssue}
          onNewIssue={openCreateModal}
        />
      )}

      {activeView === "board" && (
        <KanbanBoard
          issues={workspace.issues}
          loading={workspace.loadingIssues}
          error={workspace.issuesError}
          hasActiveFilters={workspace.hasActiveFilters}
          mutatingId={workspace.mutatingId}
          onRetry={() => workspace.loadIssues()}
          onClearFilters={workspace.clearFilters}
          onNewIssue={openCreateModal}
          onOpenDetail={setDetailIssue}
          onEdit={openEditModal}
          onDelete={setDeleteTarget}
          onStatusChange={handleStatusChange}
        />
      )}

      {activeView === "list" && (
        <IssueListView
          issues={workspace.issues}
          loading={workspace.loadingIssues}
          error={workspace.issuesError}
          hasActiveFilters={workspace.hasActiveFilters}
          mutatingId={workspace.mutatingId}
          onRetry={() => workspace.loadIssues()}
          onClearFilters={workspace.clearFilters}
          onNewIssue={openCreateModal}
          onOpenDetail={setDetailIssue}
          onEdit={openEditModal}
          onDelete={setDeleteTarget}
          onStatusChange={handleStatusChange}
        />
      )}

      {formState.open && (
        <IssueFormModal
          issue={formState.issue}
          onSubmit={handleFormSubmit}
          onClose={closeFormModal}
        />
      )}

      {liveDetailIssue && (
        <IssueDetailModal
          issue={liveDetailIssue}
          isBusy={workspace.mutatingId === liveDetailIssue.id}
          onClose={() => setDetailIssue(null)}
          onEdit={openEditModal}
          onDelete={setDeleteTarget}
          onStatusChange={handleStatusChange}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete issue?"
          message={`Permanently delete "${deleteTarget.title}"? This action cannot be undone.`}
          confirmLabel="Delete issue"
          isBusy={workspace.mutatingId === deleteTarget.id}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      <Toast toast={workspace.toast} onDismiss={workspace.dismissToast} />
    </Layout>
  );
}

export default App;
