# DevTrack — Requirements Specification

This document defines the target behavior. See [test results](test-results.md) for the checks actually run.

## 1. Problem Statement

Software developers and small engineering teams routinely juggle three distinct types of work: **bugs** (defects to fix), **feature requests** (new capabilities to build), and **development tasks** (maintenance, refactors, documentation, and chores). When these items are scattered across sticky notes, chat threads, or ad-hoc spreadsheets, work gets duplicated, critical bugs lose visibility, and progress becomes hard to assess.

**DevTrack** solves this by providing a focused, single-workspace issue management web application where developers can capture, categorize, prioritize, track, search, filter, sort, and visualize engineering issues—backed by persistent MongoDB storage and a clean REST API.

---

## 2. Objectives

1. Provide a complete, reliable **CRUD workflow** for bugs, feature requests, and development tasks.
2. Enable clear tracking of issue **status**, **category**, and **priority** through both a **list view** and an interactive **Kanban board**.
3. Refresh **dashboard statistics** on initial load and after successful mutations so progress and high-priority risk are visible at a glance.
4. Support fast issue discovery via **keyword search**, **multi-facet filtering**, and **flexible sorting** executed server-side against MongoDB.
5. Enforce strict **input validation** and **centralized error handling** across both the API and the UI.
6. Deliver a **responsive, accessible interface** that works cleanly on desktop, tablet, and mobile viewports.
7. Maintain a **simple, understandable JavaScript codebase** with minimal dependencies, automated API tests, and reproducible manual verification—suitable for independent explanation during an internship assessment.

---

## 3. Scope

### 3.1 In Scope
- Issue creation, reading (list & detail), partial/full editing, and deletion.
- Issue classification by:
  - **Category**: `bug`, `feature`, `task`
  - **Priority**: `low`, `medium`, `high`, `critical`
  - **Status**: `todo`, `in_progress`, `in_review`, `done`
- Dashboard view with total counts, completion rate, open critical count, and breakdowns by status, category, and priority.
- Kanban board grouped into four status columns supporting both drag-and-drop and control-based status updates (for touch/keyboard accessibility).
- Issue list view (tabular on desktop, stacked cards on narrow screens) with quick edit, status update, view, and delete actions.
- Server-side keyword search (matching title and description), combined filters (status, category, priority), and sorting (created date, updated date, title, priority, status, category) in ascending or descending order.
- MongoDB persistence via Mongoose with schema constraints and indexes.
- Server-side request validation and centralized JSON error responses.
- Optional seed script to populate realistic sample issues for local demonstration and manual testing.
- Automated API integration tests covering happy paths, edge cases, and error responses.
- Documented manual workflow verification checklist.

### 3.2 Out of Scope (Explicit Exclusions)
To prevent scope creep and keep the solution maintainable for the assessment timeframe, the following are **not** included:
- User authentication, login, accounts, or role-based access control (RBAC).
- Multi-user/team workspaces, projects, or multi-tenancy.
- Assignees, mentions, watchers, or notification systems (email/push).
- Comments, activity history logs, or file/image attachments.
- Real-time multi-client collaboration (WebSockets / Socket.IO).
- Server-side pagination (can be added later if dataset grows past a few hundred issues).
- Custom workflow states, drag-and-drop manual card reordering within a column, or sprint/roadmap planning.
- External integrations (GitHub, Jira, Slack) or deployment pipelines.

---

## 4. Target User

- **Primary Actor**: A software developer (or assessment reviewer) using a single shared workspace to organize, prioritize, and verify engineering issues across desktop and mobile browsers.

---

## 5. User Stories & Acceptance Criteria

### US-01: Create an Issue
> As a developer, I want to create a new bug, feature request, or task so that I can capture engineering work in one place.

**Acceptance Criteria**
- A primary **New Issue** action is accessible from all views.
- The form accepts `title` (required, 3–120 chars), `description` (optional, max 2000 chars), `category` (default `task`), `priority` (default `medium`), and `status` (default `todo`).
- Invalid inputs display clear field-level validation messages without closing the form or losing entered data.
- Submitting a valid issue sends `POST /api/issues`, persists the record in MongoDB, returns `201 Created`, closes the modal, shows confirmation feedback, and refreshes the active view and dashboard statistics.

### US-02: View Issue Details
> As a developer, I want to inspect an issue's full details so that I can read the complete description and metadata.

**Acceptance Criteria**
- Clicking an issue in the List view or Kanban board opens a detail modal showing title, full description, status, category, priority, created timestamp, and last updated timestamp.
- From the detail modal, the developer can change the status directly, open the edit form, or trigger deletion.

### US-03: Edit an Issue
> As a developer, I want to edit an existing issue's details so that I can keep scope, priority, and status accurate.

**Acceptance Criteria**
- Clicking **Edit** opens the issue form pre-populated with the current values.
- Saving sends `PATCH /api/issues/:id` and returns `200 OK` with the updated record.
- Validation enforces the same rules as creation.
- Updating `title`, `description`, `category`, `priority`, or `status` immediately reflects across Dashboard, Kanban Board, and Issue List and updates `updatedAt`.

### US-04: Delete an Issue
> As a developer, I want to delete an obsolete or duplicate issue so that my workspace stays clean.

**Acceptance Criteria**
- Clicking **Delete** presents a confirmation dialog before any destructive request is sent.
- Cancelling the dialog leaves the issue unchanged.
- Confirming sends `DELETE /api/issues/:id`, removes the document from MongoDB, closes related modals, refreshes the active view and statistics, and displays a confirmation notice.

### US-05: Manage Status on the Kanban Board
> As a developer, I want to view issues grouped by workflow status and move them between columns so that I can track work in progress.

**Acceptance Criteria**
- The Board view displays four columns in order: **To Do**, **In Progress**, **In Review**, and **Done**, each showing its item count.
- Dragging a card onto another column triggers `PATCH /api/issues/:id` with the new `status`.
- Each card also includes an accessible status `<select>` control so users on touchscreens or keyboards can move issues without drag-and-drop.
- If the API call fails, the card reverts to its previous column and an error toast is displayed.
- Empty columns display a subtle placeholder drop target.

### US-06: Browse Issues in a List View
> As a developer, I want a compact list of all issues so that I can scan and compare items quickly.

**Acceptance Criteria**
- Desktop view displays a clean table with Title, Category, Priority, Status, Updated Date, and Actions.
- Mobile view (narrow viewports) adapts into stacked readable cards with no horizontal overflow or clipped controls.
- Each row provides quick status change, edit, and delete controls.
- When no issues match, an empty state explains whether the workspace is empty or filters need clearing.

### US-07: Search Issues
> As a developer, I want to search issues by keyword so that I can find relevant items quickly.

**Acceptance Criteria**
- A search input queries `GET /api/issues?search=<term>` against both `title` and `description` (case-insensitive).
- Special regex characters (e.g., `(`, `[`, `*`, `.`, `\`) are safely escaped and never cause server errors.
- Clearing the search restores the unfiltered results.
- Search input is debounced (~300 ms) to avoid redundant API requests while typing.

### US-08: Filter Issues
> As a developer, I want to filter issues by status, category, and priority so that I can focus on a subset of work.

**Acceptance Criteria**
- Dropdown filters are provided for `category`, `priority`, and `status` (plus an **All** option for each).
- Filters combine with logical `AND` and compose seamlessly with `search` and sorting.
- A **Clear filters** control resets search, category, priority and status while retaining the selected sort order.
- Filters work consistently in both Issue List and Kanban Board views.

### US-09: Sort Issues
> As a developer, I want to sort issues so that I can inspect the most urgent or recent work first.

**Acceptance Criteria**
- Supported sort fields: `createdAt` (default, newest first), `updatedAt`, `title`, `priority`, `status`, and `category`.
- Users can toggle sort order between ascending (`asc`) and descending (`desc`).
- Priority sorting orders by severity (`critical` > `high` > `medium` > `low` for `desc`), **not** alphabetically.

### US-10: View Dashboard Statistics
> As a developer, I want summary metrics and breakdowns so that I can understand overall workload and progress at a glance.

**Acceptance Criteria**
- Dashboard displays KPI cards for: **Total Issues**, **In Progress**, **Completed** (with completion rate %), and **Open Critical** (`priority === critical` and `status !== done`).
- Distribution charts/bars visualize counts and percentages across Status, Category, and Priority.
- All statistics are computed server-side from live MongoDB data via `GET /api/issues/stats`.
- When the workspace has zero issues, all metrics display `0` and completion rate displays `0%` (no `NaN` or division-by-zero errors).

### US-11: Handle Errors & Edge Cases Gracefully
> As a developer, I want clear, actionable feedback when something goes wrong so that I am never left with a broken or blank screen.

**Acceptance Criteria**
- Malformed JSON, invalid MongoDB ObjectIds, missing resources, and invalid enum/field values return structured JSON errors (`400` or `404`) from the API.
- Unexpected server errors return `500` with a safe generic message (no stack traces leaked in production).
- The UI displays loading states during fetches, error banners with a retry action on request failures, and never crashes on empty or unexpected error responses.

### US-12: Persist Data Across Restarts
> As a developer, I want my issues stored reliably in MongoDB so that refreshing the browser or restarting the server preserves my data.

**Acceptance Criteria**
- All create, update, and delete operations write to MongoDB before returning success.
- Hard-refreshing the browser or restarting the backend process retains every persisted issue and exact dashboard totals.

---

## 6. Functional Requirements Summary

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Issue CRUD via REST API and UI | Must |
| FR-02 | Status, category, and priority enums and transitions | Must |
| FR-03 | Server-computed dashboard statistics | Must |
| FR-04 | 4-column Kanban board (DnD + dropdown move) | Must |
| FR-05 | Responsive issue list view | Must |
| FR-06 | Combined server-side search, filter, and sort | Must |
| FR-07 | MongoDB persistence with Mongoose schema validation | Must |
| FR-08 | Request validation & centralized error handling | Must |
| FR-09 | Health check endpoint (`GET /api/health`) | Must |
| FR-10 | Optional seed script for sample issues | Should |

---

## 7. Non-Functional Requirements

- **Language**: JavaScript (ES Modules) throughout backend and frontend.
- **Simplicity & Maintainability**: Clear separation of concerns (routes → controllers → services → models on backend; API client → components → styles on frontend). No unnecessary abstractions or dependencies.
- **Responsiveness**: Usable at `375px` (mobile), `768px` (tablet), and `1280px+` (desktop) with no broken layouts or inaccessible actions.
- **Accessibility**: Semantic HTML elements, associated form labels, keyboard-reachable controls and dialogs (`Escape` to close modals), visible focus rings, and non-drag status controls on Kanban cards.
- **Security Basics**: Parameterized Mongoose queries, escaped regex search input, explicit field allowlisting on create/update, CORS restricted via environment variable, and `.env` excluded from version control.
- **Reliability & Testability**: Express app exported separately from server startup so automated integration tests can execute cleanly without port collisions.
