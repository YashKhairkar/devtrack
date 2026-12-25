# DevTrack — Architecture Specification

## 1. System Overview

DevTrack follows a straightforward three-tier MERN architecture: a **React** single-page application communicating over JSON REST APIs with a **Node.js / Express** backend, which persists data in **MongoDB** via **Mongoose**.

```mermaid
flowchart LR
    User["Developer Browser\n(Desktop / Mobile)"] --> Client["React SPA (Vite)\nDashboard • Kanban • List"]
    Client -->|HTTP JSON /api/*| Server["Express API (Node.js)\nRoutes → Controllers → Services"]
    Server --> DB[("MongoDB\nissues collection")]
    Tests["Automated API Tests\n(node:test + supertest)"] -->|HTTP JSON /api/*| Server
    Tests -.-> MemDB[("In-Memory MongoDB\n(mongodb-memory-server)")]
```

### Architectural Principles
- **Single-responsibility layering**: Thin route definitions, validation at the boundary, HTTP handling in controllers, database logic in services, schema enforcement in Mongoose.
- **JavaScript everywhere**: Consistent ES Modules (`"type": "module"`) across `server/` and `client/`.
- **Minimal dependencies**: Use built-in Node and browser capabilities (`node --watch`, `node --test`, `fetch`, HTML5 Drag and Drop, CSS custom properties) instead of heavyweight frameworks.
- **Testability by design**: `server/src/app.js` constructs and exports the Express app without binding a port or connecting to a database, allowing tests to inject their own database lifecycle cleanly.

---

## 2. Technology Stack & Dependency Rationale

| Layer | Choice | Why |
|---|---|---|
| Runtime | Node.js (LTS / installed runtime, ESM) | Mandatory stack; native `--watch` and `--test` runner remove extra tools. |
| Backend Framework | `express` | Mandatory stack; minimal, standard routing and middleware model. |
| Database & ODM | MongoDB + `mongoose` | Mandatory stack; schema validation, timestamps, indexes, aggregation. |
| Env & CORS | `dotenv`, `cors` | Standard config loading and explicit dev/prod origin handling. |
| Validation | Custom JS validator module | Zero extra dependency; easy to read, test, and explain. |
| Frontend Framework | `react`, `react-dom` (via `vite`) | Mandatory stack; fast dev server with `/api` proxy and simple builds. |
| Styling | Plain CSS with custom properties | Zero CSS framework bloat; clean responsive Grid/Flexbox and theme tokens. |
| HTTP Client | Native browser `fetch` | No need for `axios` for a small REST surface. |
| API Testing | `node:test`, `supertest`, `mongodb-memory-server` | Native runner + standard HTTP assertions + isolated DB per test run. |

---

## 3. Repository & Folder Structure

```text
DevTrack/
├── package.json                     # Convenience scripts for dev, build, test, seed
├── .gitignore                       # Excludes node_modules, .env, dist
├── README.md                        # Setup, env vars, scripts, API summary
├── docs/
│   ├── requirements.md
│   ├── architecture.md
│   ├── implementation-plan.md
│   └── test-plan.md
├── server/
│   ├── package.json
│   ├── .env.example                 # MONGODB_URI, PORT, CLIENT_ORIGIN, NODE_ENV
│   ├── src/
│   │   ├── app.js                   # Express app factory (middleware + routes + errors)
│   │   ├── server.js                # Entry point: connect DB & listen on PORT
│   │   ├── config/
│   │   │   ├── env.js               # Environment config with safe defaults
│   │   │   └── db.js                # Mongoose connect/disconnect helpers
│   │   ├── constants/
│   │   │   └── issueConstants.js    # Enums, defaults, allowed sort fields
│   │   ├── models/
│   │   │   └── Issue.js             # Mongoose schema, indexes, toJSON transform
│   │   ├── validators/
│   │   │   └── issueValidator.js    # Create, update, and query validation
│   │   ├── services/
│   │   │   └── issueService.js      # Queries, priority sort pipeline, stats aggregation
│   │   ├── controllers/
│   │   │   └── issueController.js   # Translates HTTP req/res to service calls
│   │   ├── routes/
│   │   │   ├── healthRoutes.js      # GET /api/health
│   │   │   └── issueRoutes.js       # /api/issues CRUD + /stats
│   │   ├── middleware/
│   │   │   ├── validateObjectId.js  # Validates :id param before hitting DB
│   │   │   └── errorHandler.js      # 404 + centralized error formatter
│   │   ├── utils/
│   │   │   ├── AppError.js          # Operational error class (statusCode, code, details)
│   │   │   └── regex.js             # Escapes user input for MongoDB $regex
│   │   └── scripts/
│   │       └── seed.js              # Sample issue loader for manual testing/demo
│   └── tests/
│       └── issues.api.test.js       # Automated REST API integration tests
└── client/
    ├── package.json
    ├── index.html
    ├── vite.config.js               # Proxies /api -> http://localhost:5000
    └── src/
        ├── main.jsx
        ├── App.jsx                  # Shell, view switcher, state orchestration, modals
        ├── constants/
        │   └── issueConstants.js    # Display labels, enum options, Kanban columns
        ├── api/
        │   └── issuesApi.js         # fetch wrapper + normalized API errors
        ├── components/
        │   ├── Layout.jsx           # Top header, view tabs, New Issue button
        │   ├── FilterBar.jsx        # Debounced search, filters, sort controls
        │   ├── DashboardView.jsx    # KPI cards + distribution progress bars
        │   ├── KanbanBoard.jsx      # 4-column board (drag-and-drop + mobile select)
        │   ├── IssueCard.jsx        # Card displayed inside a Kanban column
        │   ├── IssueListView.jsx    # Responsive table (desktop) / cards (mobile)
        │   ├── IssueFormModal.jsx   # Create & Edit form modal with field errors
        │   ├── IssueDetailModal.jsx # Full issue view with quick actions
        │   ├── ConfirmDialog.jsx    # Delete confirmation modal
        │   ├── StatusBadge.jsx      # Category / priority / status badge
        │   └── EmptyState.jsx       # Reusable empty & error state display
        └── styles/
            ├── tokens.css           # Colors, spacing, typography, shadows, radii
            └── app.css              # Layout, components, responsive media queries
```

---

## 4. Database Schema

### Collection: `issues`

| Field | Type | Required | Default | Constraints |
|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Generated | Serialized in API JSON as `id` (string). |
| `title` | `String` | Yes | — | Trimmed; length `3..120` chars. |
| `description` | `String` | No | `""` | Trimmed; max length `2000` chars. |
| `category` | `String` | Yes | `"task"` | Enum: `"bug" \| "feature" \| "task"`. |
| `priority` | `String` | Yes | `"medium"` | Enum: `"low" \| "medium" \| "high" \| "critical"`. |
| `status` | `String` | Yes | `"todo"` | Enum: `"todo" \| "in_progress" \| "in_review" \| "done"`. |
| `createdAt` | `Date` | Auto | Now | Managed by Mongoose `timestamps: true`. |
| `updatedAt` | `Date` | Auto | Now | Managed by Mongoose `timestamps: true`. |

### JSON Serialization (`toJSON` transform)
```js
{
  virtuals: false,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
}
```

### Example API Document
```json
{
  "id": "676e1f2a9c3b4d5e6f7a8b9c",
  "title": "Fix login button alignment on narrow screens",
  "description": "On viewports under 400px, the submit button overflows its container padding.",
  "category": "bug",
  "priority": "high",
  "status": "in_progress",
  "createdAt": "2026-12-25T14:20:00.000Z",
  "updatedAt": "2026-12-26T08:15:00.000Z"
}
```

### Indexes
- `{ status: 1, priority: 1 }` — accelerates common filter combinations and dashboard queries.
- `{ category: 1 }` — speeds up category filtering.
- `{ createdAt: -1 }` — supports the default newest-first sort efficiently.

---

## 5. API Contracts

**Base Path**: `/api`  
**Content-Type**: `application/json`

### 5.1 Endpoint Summary

| Method | Endpoint | Purpose | Success Status |
|---|---|---|---|
| `GET` | `/api/health` | Service & MongoDB connection status | `200` (or `503` if DB disconnected) |
| `GET` | `/api/issues/stats` | Aggregated dashboard statistics | `200` |
| `GET` | `/api/issues` | List issues with search, filter, sort | `200` |
| `GET` | `/api/issues/:id` | Retrieve a single issue by ID | `200` |
| `POST` | `/api/issues` | Create a new issue | `201` |
| `PATCH` | `/api/issues/:id` | Partially update an existing issue | `200` |
| `DELETE` | `/api/issues/:id` | Delete an issue by ID | `200` |

> **Routing Order**: `GET /api/issues/stats` **must** be registered before `GET /api/issues/:id` so Express does not treat `"stats"` as an `:id` parameter.

---

### 5.2 Detailed Endpoint Contracts

#### `GET /api/health`
Response (`200 OK`):
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-26T08:30:00.000Z"
}
```
Response (`503 Service Unavailable`, when Mongoose connection state is not connected):
```json
{
  "status": "degraded",
  "database": "disconnected",
  "timestamp": "2026-12-26T08:30:00.000Z"
}
```

#### `GET /api/issues`
Query parameters (all optional):
- `search`: string (trimmed, max 100 chars). Escaped and matched case-insensitively via `$regex` against `title` or `description`.
- `status`: `todo | in_progress | in_review | done`
- `category`: `bug | feature | task`
- `priority`: `low | medium | high | critical`
- `sortBy`: `createdAt | updatedAt | title | priority | status | category` (default: `createdAt`)
- `order`: `asc | desc` (default: `desc`)

Invalid enum values for `status`, `category`, `priority`, `sortBy`, or `order` return `400 VALIDATION_ERROR`.

**Priority sorting strategy**: Alphabetical sorting orders priorities incorrectly (`critical`, `high`, `low`, `medium`). When `sortBy === "priority"`, `issueService` runs a MongoDB aggregation pipeline that computes a temporary numeric `priorityRank` via `$switch`:
- `low` → `1`, `medium` → `2`, `high` → `3`, `critical` → `4`
It sorts by `priorityRank` (`order`), ties broken by `createdAt: -1`, then strips `priorityRank` and formats `_id` → `id`.

Response (`200 OK`):
```json
{
  "data": [
    {
      "id": "676e1f2a9c3b4d5e6f7a8b9c",
      "title": "Fix login button alignment on narrow screens",
      "description": "On viewports under 400px...",
      "category": "bug",
      "priority": "high",
      "status": "in_progress",
      "createdAt": "2026-12-25T14:20:00.000Z",
      "updatedAt": "2026-12-26T08:15:00.000Z"
    }
  ],
  "meta": {
    "total": 1
  }
}
```

#### `GET /api/issues/stats`
Computed with a single MongoDB `$facet` aggregation pipeline so every breakdown always returns all keys initialized to `0`.

Response (`200 OK`):
```json
{
  "data": {
    "total": 12,
    "completionRate": 25,
    "openCritical": 2,
    "byStatus": {
      "todo": 4,
      "in_progress": 3,
      "in_review": 2,
      "done": 3
    },
    "byCategory": {
      "bug": 5,
      "feature": 4,
      "task": 3
    },
    "byPriority": {
      "low": 2,
      "medium": 5,
      "high": 3,
      "critical": 2
    }
  }
}
```

#### `GET /api/issues/:id`
- `200 OK`: `{ "data": <Issue> }`
- `400 Bad Request`: `INVALID_ID` if `:id` is not a valid 24-hex ObjectId.
- `404 Not Found`: `NOT_FOUND` if no issue exists with that ID.

#### `POST /api/issues`
Request body:
```json
{
  "title": "Add keyboard shortcut to open New Issue modal",
  "description": "Pressing N outside an input field opens the create modal.",
  "category": "feature",
  "priority": "low",
  "status": "todo"
}
```
- Only allowlisted fields (`title`, `description`, `category`, `priority`, `status`) are accepted; unexpected fields are rejected or explicitly ignored (we will **reject unknown fields** with `400 VALIDATION_ERROR` so typos fail loudly—especially helpful for API tests).
- `201 Created`: `{ "data": <Issue> }`
- `400 Bad Request`: `VALIDATION_ERROR` with field-level `details`.

#### `PATCH /api/issues/:id`
Request body: one or more allowlisted fields (`title`, `description`, `category`, `priority`, `status`). Empty body `{}` returns `400 VALIDATION_ERROR`.
- `200 OK`: `{ "data": <Issue> }`
- `400 Bad Request`: `INVALID_ID` or `VALIDATION_ERROR`
- `404 Not Found`: `NOT_FOUND`

#### `DELETE /api/issues/:id`
- `200 OK`: `{ "data": { "id": "676e1f2a9c3b4d5e6f7a8b9c" }, "message": "Issue deleted successfully" }`
- `400 Bad Request`: `INVALID_ID`
- `404 Not Found`: `NOT_FOUND`

---

### 5.3 Centralized Error Format

All `4xx` and `5xx` responses share one consistent structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "title",
        "message": "Title must be between 3 and 120 characters"
      }
    ]
  }
}
```

| Error Code | HTTP Status | Trigger |
|---|---|---|
| `VALIDATION_ERROR` | `400` | Invalid/missing body fields, unknown fields, empty PATCH, invalid query params |
| `INVALID_JSON` | `400` | Malformed JSON body (`SyntaxError` from `express.json()`) |
| `INVALID_ID` | `400` | Non-ObjectId `:id` parameter or Mongoose `CastError` |
| `NOT_FOUND` | `404` | Issue ID does not exist, or unmatched `/api/*` route |
| `INTERNAL_ERROR` | `500` | Unhandled exception (details suppressed when `NODE_ENV=production`) |

---

## 6. Frontend Architecture

### View Navigation
No router dependency is required for three tightly coupled views sharing the same dataset. `App.jsx` manages `activeView`:
- `dashboard` — KPI summary cards + distribution bars (always backed by `GET /api/issues/stats`).
- `board` — 4-column Kanban board backed by `GET /api/issues` with active search/filters/sort.
- `list` — Responsive issue table/card list backed by the same filtered `GET /api/issues` query.

### Data Flow
- `App.jsx` owns:
  - `issues` (current filtered list for Board & List)
  - `stats` (live summary metrics for Dashboard)
  - `filters` (`{ search, status, category, priority, sortBy, order }`)
  - loading/error state + toast notification banner
  - modal state (`create`, `edit`, `detail`, `deleteConfirm`)
- After any successful mutation (`POST`, `PATCH`, `DELETE`), the UI updates state and re-fetches `stats` (and `issues` if filters could affect visibility, e.g., when a status filter is active during a Kanban move).
- On Kanban move failure, the UI rolls back the optimistic column move and shows a clear error banner.

### Responsive Breakpoints
- **Desktop (`>= 1024px`)**: 4-column Kanban grid; full tabular Issue List; 4-column KPI row.
- **Tablet (`640px – 1023px`)**: 2-column Kanban grid (2x2) or horizontally scrollable columns; compact table; 2-column KPI grid.
- **Mobile (`< 640px`)**: Single-column stacked Kanban sections (each card has a status `<select>`); Issue List renders stacked cards; 1–2 column KPI grid; full-width filter controls and modals.

### Security & Defensive Practices
- Escape special regex characters in `search` before constructing MongoDB `$regex` to prevent errors and ReDoS.
- Set `express.json({ limit: "100kb" })` to cap request body size.
- Configure `cors` with `CLIENT_ORIGIN` from environment (defaulting to `http://localhost:5173` in development).
- Keep `.env` untracked and commit `.env.example` with placeholders only.
- Use `rel="noopener noreferrer"` on any external links if added later, and rely on React's default text escaping (never `dangerouslySetInnerHTML`).
