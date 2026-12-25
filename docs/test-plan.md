# DevTrack — Test Plan

## 1. Testing Strategy

DevTrack uses a pragmatic, two-layer testing strategy appropriate for a focused MERN internship assessment—delivering high confidence without heavy E2E browser frameworks or fragile mocking:

1. **Automated API Integration Tests** (`server/tests/issues.api.test.js`)
   - **Tools**: Node built-in test runner (`node:test`), `node:assert/strict`, `supertest`, and `mongodb-memory-server` (with `TEST_MONGODB_URI` fallback).
   - **Approach**: Spin up the real Express app (`src/app.js`) against a clean, isolated MongoDB instance. Reset the `issues` collection between tests so every test is deterministic and independent.
   - **Coverage**: Full REST contract, MongoDB persistence, validation rules, error envelope, search/filter/sort logic (including non-alphabetical priority sorting and escaped regex), and dashboard statistics aggregation.
2. **Build & Runtime Smoke Checks**
   - `npm run build` in `client/` verifies bundling and catches import/syntax issues.
   - Clean server startup check and `GET /api/health` confirm env loading and database connectivity.
3. **Manual End-to-End Workflow Verification**
   - Structured UI walkthrough across Dashboard, Kanban Board, Issue List, modals, error recovery, data persistence, and responsive breakpoints (`375px`, `768px`, `1280px+`).

---

## 2. Test Environment Setup

| Mode | Database | Command (planned) |
|---|---|---|
| Automated API tests (default) | Isolated in-memory MongoDB (`mongodb-memory-server`) | `npm test` (runs in `server/`) |
| Automated API tests (offline fallback) | Dedicated test DB via `TEST_MONGODB_URI` | `TEST_MONGODB_URI=mongodb://127.0.0.1:27017/devtrack_test npm test` |
| Manual UI verification | Local MongoDB or Atlas (`server/.env`) with optional seed data | `npm run seed` then `npm run dev` |

> **Isolation Rule**: Automated tests must **never** connect to the development `MONGODB_URI` database. The test suite only uses `mongodb-memory-server` or an explicit `TEST_MONGODB_URI`.

---

## 3. Automated API Test Matrix

### 3.1 Health Check
| ID | Test Case | Expected Result |
|---|---|---|
| API-01 | `GET /api/health` when DB is connected | `200`, `{ status: "ok", database: "connected", timestamp }` |

### 3.2 Create Issue (`POST /api/issues`)
| ID | Test Case | Expected Result |
|---|---|---|
| API-02 | Valid full payload | `201`, persisted fields returned with string `id`, `createdAt`, `updatedAt`; no `_id` or `__v` |
| API-03 | Minimal payload (`title` only) | `201`, defaults applied: `description: ""`, `category: "task"`, `priority: "medium"`, `status: "todo"` |
| API-04 | Missing or empty `title` | `400`, `VALIDATION_ERROR` with `title` in `details` |
| API-05 | `title` shorter than 3 chars or longer than 120 chars | `400`, `VALIDATION_ERROR` |
| API-06 | `description` longer than 2000 chars | `400`, `VALIDATION_ERROR` |
| API-07 | Invalid `category`, `priority`, or `status` enum | `400`, `VALIDATION_ERROR` |
| API-08 | Unknown/extra property in request body | `400`, `VALIDATION_ERROR` |
| API-09 | Malformed JSON request body | `400`, `INVALID_JSON` |

### 3.3 Read Issues (`GET /api/issues` & `GET /api/issues/:id`)
| ID | Test Case | Expected Result |
|---|---|---|
| API-10 | List issues on empty database | `200`, `{ data: [], meta: { total: 0 } }` |
| API-11 | List returns seeded issues sorted by `createdAt` desc by default | `200`, correct count and descending timestamp order |
| API-12 | `GET /api/issues/:id` with valid existing ID | `200`, exact matching issue |
| API-13 | `GET /api/issues/:id` with valid non-existent ObjectId | `404`, `NOT_FOUND` |
| API-14 | `GET /api/issues/:id` with malformed ID (e.g., `abc123`) | `400`, `INVALID_ID` |

### 3.4 Update Issue (`PATCH /api/issues/:id`)
| ID | Test Case | Expected Result |
|---|---|---|
| API-15 | Partial update (status only) | `200`, status changed, other fields preserved, `updatedAt >= createdAt` |
| API-16 | Multi-field update (title, description, category, priority, status) | `200`, all fields updated and persisted in subsequent `GET` |
| API-17 | Empty update body `{}` | `400`, `VALIDATION_ERROR` |
| API-18 | Invalid field value or unknown field on update | `400`, `VALIDATION_ERROR` |
| API-19 | Valid non-existent ID | `404`, `NOT_FOUND` |
| API-20 | Malformed ID | `400`, `INVALID_ID` |

### 3.5 Delete Issue (`DELETE /api/issues/:id`)
| ID | Test Case | Expected Result |
|---|---|---|
| API-21 | Delete existing issue | `200`, confirmation message + `id`; subsequent `GET /:id` returns `404` |
| API-22 | Delete non-existent ID | `404`, `NOT_FOUND` |
| API-23 | Delete malformed ID | `400`, `INVALID_ID` |

### 3.6 Search, Filtering & Sorting (`GET /api/issues`)
| ID | Test Case | Expected Result |
|---|---|---|
| API-24 | Case-insensitive `search` matching `title` | `200`, only matching issues returned |
| API-25 | Case-insensitive `search` matching `description` | `200`, only matching issues returned |
| API-26 | `search` containing regex metacharacters (`[bug]`, `(v2.0)*`) | `200`, literal match without server error |
| API-27 | Filter by `status`, `category`, and `priority` individually | `200`, exact subset returned |
| API-28 | Combined `search` + `status` + `category` + `priority` | `200`, intersection (logical `AND`) returned |
| API-29 | `sortBy=priority&order=desc` | `200`, ordered `critical` → `high` → `medium` → `low` |
| API-30 | `sortBy=priority&order=asc` | `200`, ordered `low` → `medium` → `high` → `critical` |
| API-31 | `sortBy=title&order=asc` | `200`, alphabetical order |
| API-32 | Invalid query enum (`status`, `category`, `priority`, `sortBy`, `order`) | `400`, `VALIDATION_ERROR` |

### 3.7 Dashboard Statistics (`GET /api/issues/stats`)
| ID | Test Case | Expected Result |
|---|---|---|
| API-33 | Stats on empty database | `200`, `total: 0`, `completionRate: 0`, `openCritical: 0`, all breakdown keys `0` |
| API-34 | Stats after creating mix of bugs/features/tasks across all statuses & priorities | `200`, exact totals, breakdown sums equal `total`, `completionRate` rounded accurately, `openCritical` excludes `done` critical issues |
| API-35 | Route order check (`stats` is not treated as `:id`) | `200`, never returns `400 INVALID_ID` |

### 3.8 Unmatched Routes
| ID | Test Case | Expected Result |
|---|---|---|
| API-36 | `GET /api/does-not-exist` | `404`, `NOT_FOUND` JSON error envelope |

---

## 4. Manual End-to-End Workflow Verification Checklist

Execute after Milestone 5 with a real browser and MongoDB connected:

- [ ] **Empty State**: With an empty DB, Dashboard shows `0` across KPIs and `0%` completion (no `NaN`); List and Kanban show helpful empty states.
- [ ] **Create Flow & Validation**:
  - Submit blank title → inline error shown, modal stays open.
  - Submit valid bug (`critical`, `todo`) → modal closes, toast appears, Dashboard `Total` and `Open Critical` increment by 1.
- [ ] **Seed Data Check**: Run seed script, refresh → sample bugs, features, and tasks populate all views accurately.
- [ ] **Edit Flow**: Open an issue, change title, category, priority, and status → changes reflect immediately across Detail, List, Kanban, and Dashboard.
- [ ] **Kanban Drag-and-Drop**: Drag a card from `To Do` to `In Progress`, and another to `Done` → column counts update and Dashboard completion rate increases.
- [ ] **Kanban Accessible Move**: Use the card's status `<select>` dropdown to move an issue to `In Review` → succeeds identically to drag-and-drop.
- [ ] **List Quick Actions**: Change status directly from the List view, open Detail modal, and verify `updatedAt` changes.
- [ ] **Delete Flow & Cancellation**:
  - Click Delete → click Cancel → issue remains unchanged.
  - Click Delete → click Confirm → issue disappears and Dashboard totals decrement.
- [ ] **Search, Filter & Sort**:
  - Search keyword matching only description → issue appears.
  - Combine category + priority + status filters → narrow results accurately.
  - Sort by Priority (`desc` then `asc`) → `critical` first, then `low` first.
  - Click **Clear filters** → full dataset returns.
- [ ] **Persistence Check**: Refresh the browser and restart the Node server → all creates, edits, status moves, and deletes persist identically.
- [ ] **Error Recovery Check**: Stop the backend server temporarily, try loading or moving an issue → friendly error banner appears with retry/rollback (no blank screen or unhandled rejection).
- [ ] **Keyboard Accessibility**: Tab through header, filters, cards, and form controls; press `Escape` to close modals; verify visible focus rings.
- [ ] **Responsive Check**: Inspect at `1280px` (desktop), `768px` (tablet), and `375px` (mobile) → no horizontal page overflow, clipped buttons, or unreadable text.

---

## 5. Defect Severity Guidelines

| Severity | Definition | Release Gate |
|---|---|---|
| **Critical** | Data loss, crashes, broken CRUD, failed persistence, security flaw | Must fix before completion |
| **Major** | Incorrect stats, broken filtering/sorting, unusable Kanban/modal flow | Must fix before completion |
| **Minor** | Small layout polish, wording typo, non-blocking visual glitch | Fix if straightforward; otherwise note in README |

---

## 6. Exit Criteria

- All 36 automated API test cases pass with exit code `0`.
- Production client build (`npm run build`) completes with zero errors.
- Manual workflow verification checklist completed with zero open Critical or Major defects.
- Browser DevTools Console shows zero uncaught errors during normal workflows.
