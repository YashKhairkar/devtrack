import { VIEWS } from "../constants/issueConstants.js";
import {
  BoardIcon,
  BrandIcon,
  DashboardIcon,
  ListIcon,
  PlusIcon,
} from "./Icons.jsx";

const VIEW_ICONS = {
  dashboard: DashboardIcon,
  board: BoardIcon,
  list: ListIcon,
};

function getHealthLabel(health) {
  if (health.loading) return "Checking API...";
  if (health.ok) return "API & DB connected";
  if (health.status === "degraded") return "Database disconnected";
  return "API unreachable";
}

export function Layout({
  activeView,
  onSelectView,
  onNewIssue,
  totalCount,
  health,
  onRetryHealth,
  children,
}) {
  const currentView = VIEWS.find((view) => view.id === activeView) || VIEWS[0];

  return (
    <div className="workspace">
      <aside className="sidebar" aria-label="Workspace sidebar">
        <div className="brand">
          <div className="brand-mark">
            <BrandIcon />
          </div>
          <div>
            <div className="brand-name">DevTrack</div>
            <div className="brand-sub">Issue Workspace</div>
          </div>
        </div>

        <div className="nav-label">Workspace</div>
        <nav className="nav-list" aria-label="Workspace navigation">
          {VIEWS.map((view) => {
            const Icon = VIEW_ICONS[view.id];
            const isActive = activeView === view.id;
            return (
              <button
                key={view.id}
                type="button"
                className={`nav-item ${isActive ? "active" : ""}`}
                onClick={() => onSelectView(view.id)}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="nav-item-left">
                  <Icon />
                  <span>{view.label}</span>
                </span>
                {view.id !== "dashboard" && typeof totalCount === "number" && (
                  <span className="nav-count" aria-label={`${totalCount} issues`}>
                    {totalCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="health-pill" role="status" aria-live="polite">
            <span className="health-info">
              <span
                className={`health-dot ${health.loading ? "" : health.ok ? "ok" : "bad"}`}
                aria-hidden="true"
              />
              <span>{getHealthLabel(health)}</span>
            </span>
            {!health.loading && !health.ok && (
              <button
                type="button"
                className="health-retry"
                onClick={onRetryHealth}
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="main-area">
        <div className="mobile-bar">
          <div className="mobile-bar-top">
            <div className="mobile-brand">
              <div className="brand-mark">
                <BrandIcon />
              </div>
              <span className="brand-name">DevTrack</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onNewIssue}
            >
              <PlusIcon />
              <span>New Issue</span>
            </button>
          </div>
          <nav className="mobile-nav" aria-label="Mobile workspace navigation">
            {VIEWS.map((view) => {
              const isActive = activeView === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  className={`mobile-nav-btn ${isActive ? "active" : ""}`}
                  onClick={() => onSelectView(view.id)}
                  aria-current={isActive ? "page" : undefined}
                >
                  {view.id === "board"
                    ? "Board"
                    : view.id === "list"
                      ? "Issues"
                      : "Dashboard"}
                </button>
              );
            })}
          </nav>
        </div>

        <header className="topbar">
          <div>
            <h1 className="topbar-title">{currentView.label}</h1>
            <p className="topbar-desc">{currentView.description}</p>
          </div>
          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-primary topbar-new-btn"
              onClick={onNewIssue}
            >
              <PlusIcon />
              <span>New Issue</span>
            </button>
          </div>
        </header>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}
