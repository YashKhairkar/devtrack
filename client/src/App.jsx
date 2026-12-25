import { useEffect, useState } from "react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

function App() {
  const [health, setHealth] = useState({
    loading: true,
    status: "checking",
    database: "unknown",
    error: null,
  });

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();
        if (!active) return;

        setHealth({
          loading: false,
          status: data.status || "unknown",
          database: data.database || "unknown",
          error: response.ok ? null : "API responded with degraded status.",
        });
      } catch {
        if (!active) return;

        setHealth({
          loading: false,
          status: "unreachable",
          database: "unknown",
          error: "Could not reach the backend API. Start the server and retry.",
        });
      }
    }

    checkHealth();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="app-shell">
      <section className="card">
        <h1>DevTrack</h1>
        <p className="subtitle">
          Developer Issue Management Workspace — Project Scaffolding
        </p>

        <div className="status-box" aria-live="polite">
          <h2>API Health Check</h2>
          {health.loading ? (
            <p>Checking backend connectivity...</p>
          ) : (
            <>
              <p>
                <strong>API Status:</strong> {health.status}
              </p>
              <p>
                <strong>Database:</strong> {health.database}
              </p>
              {health.error && <p className="error-text">{health.error}</p>}
            </>
          )}
        </div>

        <p className="hint">
          Business logic (issue CRUD, dashboard statistics, Kanban board, list
          view, search, filtering, and sorting) will be implemented in upcoming
          milestones.
        </p>
      </section>
    </main>
  );
}

export default App;
