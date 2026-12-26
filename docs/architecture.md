# DevTrack — Architecture Specification

## 1. System Overview

The React client sends JSON requests to Express. An issue controller validates each request and delegates data access to the issue service. Mongoose connects the service to MongoDB. The test suite runs a separate instance of the Express app.

```mermaid
flowchart LR
    Client["React in the browser"] -->|"/api via Vite in development"| Server["Express application"]
    Server --> Service["Issue service and Mongoose"]
    Service --> DB[("MongoDB issues")]
    Tests["Supertest"] --> TestApp["Express test instance"]
    TestApp --> TestDB[("Disposable MongoDB")]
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
| Runtime | Node.js (ES modules) | Mandatory stack; native `--watch` and `--test` runner remove extra tools. |
| Backend Framework | `express` | Mandatory stack; minimal, standard routing and middleware model. |
| Database & ODM | MongoDB + `mongoose` | Mandatory stack; schema validation, timestamps, indexes, aggregation. |
| Env & CORS | `dotenv`, `cors` | Standard config loading and explicit dev/prod origin handling. |
| Validation | Custom JS validator module | Zero extra dependency; easy to read, test, and explain. |
| Frontend Framework | `react`, `react-dom` (via `vite`) | Mandatory stack; fast dev server with `/api` proxy and simple builds. |
| Styling | Plain CSS with custom properties | Zero CSS framework bloat; clean responsive Grid/Flexbox and theme tokens. |
| HTTP Client | Native browser `fetch` | No need for `axios` for a small REST surface. |
| API Testing | `node:test`, `supertest`, `mongodb-memory-server-core` | Native runner + standard HTTP assertions + isolated DB per test run. |

---

## 3. Repository and responsibilities

The [README](../README.md) lists the project layout, environment templates and commands. The root package delegates to the two packages with lockfiles.

| Entry point | Responsibility |
|---|---|
| [Server startup](../server/src/server.js) | Connect to MongoDB before listening. Close the HTTP server and disconnect on shutdown. |
| [App factory](../server/src/app.js) | Configure CORS and JSON parsing, mount routes and format errors. |
| [Issue router](../server/src/routes/issueRoutes.js) | Register collection, statistics and ID routes. Check IDs before dispatch. |
| [Controller](../server/src/controllers/issueController.js) and [validators](../server/src/validators/issueValidator.js) | Check input, normalize fields, map missing issues to 404 and serialize results. |
| [Service](../server/src/services/issueService.js) and [model](../server/src/models/Issue.js) | Query and mutate issues, compute metrics and enforce schema rules. |
| [React app](../client/src/App.jsx) | Select the active view and coordinate the create, detail, edit and delete dialogs. |
| [Workspace hook](../client/src/hooks/useIssuesWorkspace.js) and [API client](../client/src/api/issuesApi.js) | Share issue data, perform HTTP requests and track request state. |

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
- `{ status: 1, priority: 1 }` — supports status and combined status/priority queries. The dashboard aggregation covers the whole collection.
- `{ category: 1 }` — speeds up category filtering.
- `{ createdAt: -1 }` — supports the default newest-first sort efficiently.

---

## 5. API Contracts

Requests use the `/api` prefix and JSON bodies. The examples below illustrate the contract.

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
A single MongoDB `$facet` aggregation counts the entire workspace. The service fills absent categories, priorities and statuses with zero. Completion is the rounded percentage of done issues, or zero for an empty collection. Open critical excludes done issues.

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
- Only `title` is required on creation. The API accepts `description`, `category`, `priority` and `status` and rejects unknown fields with `400 VALIDATION_ERROR`.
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

Request errors use the following structure. The health endpoint reports degraded service using its own status payload.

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
| `CONFLICT` | `409` | Duplicate key reported by MongoDB |
| `INTERNAL_ERROR` | `500` | Unhandled exception (details suppressed when `NODE_ENV=production`) |

---

## 6. Frontend Architecture

### View Navigation
No router dependency is required for three tightly coupled views sharing the same dataset. `App.jsx` manages `activeView`:
- `dashboard` — KPI summary cards + distribution bars (always backed by `GET /api/issues/stats`).
- `board` — 4-column Kanban board backed by `GET /api/issues` with active search/filters/sort.
- `list` — Responsive issue table/card list backed by the same filtered `GET /api/issues` query.

### Data flow

- `App.jsx` holds navigation and modal state. Issue details come from the loaded list. A separate GET by ID is available to API consumers.
- `useIssuesWorkspace` loads health, issue results and statistics. Search waits 300 ms after typing. The list and board share filters and sort order. The dashboard preview uses up to five results from this same query, while its totals cover the entire workspace.
- After each successful mutation, the hook reloads the issue query and statistics. A status change updates the local list immediately. If the update fails, the hook restores the previous list and shows an error toast.
- The client uses `/api` by default. Both example files select port 5001 for the backend. The server and Vite proxy fall back to 5000 without port overrides. A production build needs its own API routing.

### Responsive breakpoints

| Viewport width | Board columns | Issue list | Metric cards per row |
|---|---:|---|---:|
| Above 1120 px | 4 | Table | 4 |
| 901–1120 px | 2 | Table | 4 |
| 641–900 px | 2 | Two columns of cards | 2 |
| Up to 640 px | 1 | Stacked cards | 1 |

The [stylesheet](../client/src/styles/app.css) replaces sidebar navigation with the mobile navigation bar at 900 px and below.

### Security & Defensive Practices
- Escape special regex characters in `search` before constructing MongoDB `$regex` to match literal text. The validator limits search input to 100 characters.
- Set `express.json({ limit: "100kb" })` to cap request body size.
- Configure `cors` with `CLIENT_ORIGIN` from environment (defaulting to `http://localhost:5173` in development).
- Keep `.env` untracked and commit `.env.example` with placeholders only.
- Use `rel="noopener noreferrer"` on any external links if added later, and rely on React's default text escaping (never `dangerouslySetInnerHTML`).
