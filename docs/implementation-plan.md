# DevTrack — Implementation Plan

## 1. Engineering Approach

The milestones below group the work by technical dependency. They describe the plan and its acceptance criteria. The [test results](test-results.md) record which checks ran. The browser integration work preceded the final Supertest suite.

---

## 2. Dependencies

### Root (`DevTrack/package.json`)
- No runtime dependencies; scripts only to simplify running server/client dev servers, tests, seed, and builds.

### Server (`DevTrack/server/package.json`)
- **Runtime**: `express`, `mongoose`, `cors`, `dotenv`
- **Dev/Test**: `supertest`, `mongodb-memory-server-core`, ESLint and its configuration packages
- Built-ins used: `node --watch`, `node --test`, `node:assert/strict`

### Client (`DevTrack/client/package.json`)
- **Runtime**: `react`, `react-dom`
- **Dev/Build**: `vite`, `@vitejs/plugin-react`, ESLint and its React plugins
- Built-ins used: native `fetch`, HTML5 Drag and Drop API, CSS custom properties

---

## 3. Milestones

```mermaid
flowchart LR
    M0["M0: Scaffolding & Config"] --> M1["M1: Backend Core & CRUD API"]
    M1 --> M2["M2: Search, Filter, Sort & Stats API"]
    M2 --> M3["M3: Automated API Tests"]
    M1 --> M4["M4: React Shell & API Integration"]
    M2 --> M4
    M4 --> M5["M5: Dashboard, Kanban, List & Modals"]
    M3 --> M6["M6: Verification, Polish & README"]
    M5 --> M6
```

### Milestone 0 — Project Scaffolding & Configuration
- **Tasks**:
  - Create `.gitignore`, root `package.json`, `server/package.json`, `server/.env.example`, `client/package.json`, and `client/vite.config.js` (with `/api` proxy configured via `client/.env.example` for port 5001).
  - Set up ES Module config (`"type": "module"`) in both packages.
  - Install minimal server and client dependencies.
- **Verification Gate**: `npm ci` succeeds cleanly in `server/` and `client/`.

### Milestone 1 — Backend Core, MongoDB Schema & Issue CRUD
- **Tasks**:
  - Implement `config/env.js`, `config/db.js`, `constants/issueConstants.js`, `utils/AppError.js`, `utils/regex.js`.
  - Implement Mongoose `Issue` model with enum constraints, length validation, timestamps, indexes, and `toJSON` transform (`_id` → `id`).
  - Implement `validators/issueValidator.js` for create/update body validation (with field allowlisting and detailed errors).
  - Implement `middleware/validateObjectId.js` and `middleware/errorHandler.js` (including malformed JSON and unmatched route `404`).
  - Implement `healthRoutes.js`, `issueService.js`, `issueController.js`, and `issueRoutes.js` for `POST`, `GET /api/issues/:id`, `PATCH`, and `DELETE`.
  - Export Express `app` from `src/app.js`; start server in `src/server.js`.
- **Verification Gate**: Server starts cleanly, `GET /api/health` returns `200`, and CRUD requests persist to MongoDB.

### Milestone 2 — Search, Filtering, Sorting, Dashboard Stats & Seed Script
- **Tasks**:
  - Extend `issueValidator.js` to validate `search`, `status`, `category`, `priority`, `sortBy`, and `order`.
  - Implement server-side query builder with safe regex escaping for `search` (`title` + `description`).
  - Implement aggregation pipeline for severity-based `priority` sorting (`critical` → `high` → `medium` → `low`).
  - Implement `GET /api/issues/stats` using a single `$facet` aggregation pipeline (registered before `/:id`).
  - Add `src/scripts/seed.js` with 12 sample bugs, feature requests, and tasks (with a safe guard against accidental duplication or explicit reset flag).
- **Verification Gate**: `GET /api/issues/stats` returns zero-filled breakdowns; combined search/filter/sort queries return accurate ordering.

### Milestone 3 — Automated API Integration Tests
- **Tasks**:
  - Configure `server/tests/issues.api.test.js` using `node:test`, `node:assert/strict`, `supertest`, and `mongodb-memory-server-core` using a temporary database per case.
  - Cover all scenarios defined in `docs/test-plan.md` (health, CRUD, validation, unknown fields, invalid IDs, 404s, malformed JSON, regex-safe search, filters, priority sorting, stats accuracy).
- **Verification Gate**: `npm test` passes 100% cleanly and exits with code `0` leaving no dangling handles or DB processes.

### Milestone 4 — Frontend Foundation & API Client
- **Tasks**:
  - Create `client/index.html`, `src/main.jsx`, `src/constants/issueConstants.js`, `src/api/issuesApi.js` (wrapping `fetch` and parsing the backend's centralized error format).
  - Set up `src/styles/tokens.css` and base layout styles in `src/styles/app.css`.
  - Build `Layout.jsx` (header, Dashboard / Board / List view switcher, **New Issue** CTA) and `StatusBadge.jsx` / `EmptyState.jsx`.
- **Verification Gate**: `npm run build` succeeds; app loads cleanly in dev mode and displays real loading/error states against the API.

### Milestone 5 — Core UI Views & Interactive Workflows
- **Tasks**:
  - **FilterBar.jsx**: Debounced keyword search, status/category/priority dropdowns, sort field + order toggle, **Clear filters** button.
  - **DashboardView.jsx**: Total, In Progress, Completed (%), Open Critical KPI cards + horizontal bar breakdowns for Status, Category, and Priority.
  - **KanbanBoard.jsx & IssueCard.jsx**: 4-column board with HTML5 Drag and Drop, drop-target highlighting, accessible status `<select>` fallback on every card, and error rollback on failed updates.
  - **IssueListView.jsx**: Responsive desktop table / mobile stacked cards with quick status change, edit, and delete actions.
  - **IssueFormModal.jsx**: Shared Create/Edit modal with client + server field validation and keyboard `Escape` support.
  - **IssueDetailModal.jsx & ConfirmDialog.jsx**: Full issue inspection and safe delete confirmation.
  - Wire toast feedback and synchronized `stats` + `issues` refresh through `useIssuesWorkspace`.
- **Verification Gate**: Every user story (US-01 through US-12) functions end-to-end against live MongoDB.

### Milestone 6 — Final Verification, Polish & Documentation
- **Tasks**:
  - Execute the full manual workflow verification checklist from `docs/test-plan.md` across desktop, tablet, and mobile viewports.
  - Verify persistence after browser refresh and server restart.
  - Run automated API tests and production frontend build (`npm run build`).
  - Write root `README.md` with setup instructions, environment variables, scripts, API quick reference, and design decisions.
- **Verification Gate**: Zero console errors, all automated tests pass, build succeeds, and manual checklist is completed.

---

## 4. Key Technical Decisions & Trade-offs

| Decision | Chosen Option | Trade-off |
|---|---|---|
| Validation | Custom JS validator + Mongoose schema | Slightly more boilerplate than `zod`, but zero extra dependency and completely transparent to inspect. |
| Navigation | State-driven view tabs in `App.jsx` | No URL deep-linking per view, but avoids routing dependency and keeps static hosting effortless. |
| Kanban Reordering | Status column moves only | Does not preserve custom drag order inside a column, which avoids sparse rank/position indexing complexity. |
| Kanban Interaction | Native HTML5 DnD + `<select>` control | Slightly less flashy animations than `dnd-kit`, but zero dependencies and better mobile/keyboard accessibility. |
| Pagination | Deferred (return all matching issues) | Ideal for small/medium workspaces and keeps Kanban complete; noted as a future enhancement past ~500 issues. |
| Test database | `mongodb-memory-server-core` starts a separate process | Each test gets a new database. The first run needs a download or a compatible local binary. |

---

## 5. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Local MongoDB service not running or misconfigured URI | Medium | High | Support both local MongoDB and MongoDB Atlas via `MONGODB_URI`; connect before listening; expose DB status in `/api/health`. |
| `mongodb-memory-server-core` binary download blocked or slow offline | Medium | Medium | Set `MONGOMS_SYSTEM_BINARY` to a compatible local mongod executable. The suite still starts its own server. |
| Regex injection or crashes from search characters like `(` or `[` | Medium | Medium | Escape all special regex metacharacters in `utils/regex.js` and add automated tests with regex characters. |
| Incorrect alphabetical sorting on `priority` | High | Medium | Implement explicit `$switch` rank mapping in `issueService.js` and verify with automated API tests. |
| Express route shadowing (`/api/issues/stats` caught by `/:id`) | High | Medium | Register `/stats` before `/:id` in `issueRoutes.js` and cover explicitly in API tests. |
| Drag-and-drop unusable on mobile touchscreens or keyboards | High | Medium | Pair HTML5 DnD with a status `<select>` control directly on every Kanban card. |
| Stale dashboard stats after mutations | Medium | Medium | Refresh `/api/issues/stats` after every successful create, update, or delete operation. |
| Scope creep adding auth/comments/real-time | Medium | High | Strictly enforce `docs/requirements.md` out-of-scope list and keep changes traceable to FR-01–FR-10. |

---

## 6. Environment variables

The [server template](../server/.env.example) uses the same API port as the [client proxy template](../client/.env.example). See the [setup instructions](../README.md#local-setup) for both files.
```env
NODE_ENV=development
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/devtrack
CLIENT_ORIGIN=http://localhost:5173
```

---

## 7. Definition of Done

- Setup, architecture, test results and review evidence agree with the delivered source.
- All endpoints match `docs/architecture.md` contracts and error envelope.
- Automated API tests pass (`npm test`).
- Frontend production build succeeds (`npm run build`) with no runtime console errors.
- Manual workflow verification checklist in `docs/test-plan.md` is verified.
- `README.md` clearly explains setup, testing, and architecture for independent review.
