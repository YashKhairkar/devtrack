# DevTrack — Test Plan

## 1. Testing Strategy

DevTrack uses three layers of verification.

1. **Automated API and validation tests** (`server/tests/`)
   - Node's test runner covers validation, error handling and HTTP boundaries. Supertest exercises the Express app against a disposable MongoDB instance in `issues.api.test.js`.
   - Some tests cover several matrix cases. See [executed results](test-results.md) for observed outcomes.
2. **Build & Runtime Smoke Checks**
   - `npm run build` in `client/` verifies bundling and catches import/syntax issues.
   - Clean server startup check and `GET /api/health` confirm env loading and database connectivity.
3. **Manual End-to-End Workflow Verification**
   - Structured UI walkthrough across Dashboard, Kanban Board, Issue List, modals, error recovery, data persistence, and responsive breakpoints (`375px`, `768px`, `1280px+`).

---

## 2. Test Environment Setup

| Mode | Database | Command from project root |
|---|---|---|
| Automated tests | Temporary MongoDB 8.0.12 started by the suite | `npm test` |
| Manual UI verification | Configured development database | Run `npm run dev:server` and `npm run dev:client` in separate terminals |

The first run downloads and caches the MongoDB binary unless a compatible binary is supplied via `MONGOMS_SYSTEM_BINARY`. Each Supertest case uses a fresh database on the temporary server. No application database URI is required. If startup fails, the suite fails.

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
| API-11 | List returns issues created by the test sorted by `createdAt` desc by default | `200`, correct count and descending timestamp order |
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
| API-34 | Stats after creating bugs, features and tasks and moving a critical issue to Done | `200`, exact totals, breakdown sums equal `total`, `completionRate` rounded accurately, `openCritical` excludes `done` critical issues |
| API-35 | Route order check (`stats` is not treated as `:id`) | `200`, never returns `400 INVALID_ID` |

### 3.8 Unmatched Routes
| ID | Test Case | Expected Result |
|---|---|---|
| API-36 | `GET /api/does-not-exist` | `404`, `NOT_FOUND` JSON error envelope |

---

## 4. Manual End-to-End Workflow Verification Checklist

Use this repeatable checklist with an isolated demo database. The boxes are blank for the next reviewer. See [test results](test-results.md) for completed automated and browser checks.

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

- The automated suite exits with code `0` and no skipped tests. The 36 scenario IDs above group API behaviors and are separate from the Node test runner’s test count.
- Production client build (`npm run build`) completes with zero errors.
- Manual workflow verification checklist completed with zero open Critical or Major defects.
- Browser DevTools Console shows zero uncaught errors during normal workflows.
