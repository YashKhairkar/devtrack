# DevTrack verification results

## Developer manual verification

I tested issue creation, reading, updating and deletion through the frontend. All four operations worked correctly. The following browser, API and automated checks were performed separately by Codex.

## Phase 5 browser integration

Chrome exercised the React client through the Vite proxy and Express against a separate local MongoDB instance. These checks ran before the automated suite below.

| Scenario | Expected and observed behavior |
|---|---|
| Validation and edits | A blank title kept the form open with a field error. A valid critical bug increased the total and open critical count. Saving a renamed title updated the list. |
| Discovery | A case-insensitive search for literal brackets in the description found the expected issue. Combining category, status and priority retained the match. Clearing filters restored both issues. Reversing priority order switched the first result. |
| Status and persistence | Dragging and the board and list selectors changed status. Two issues, one completed, still showed 50% completion after browser reload and an API restart. |
| Error recovery | A simulated failed PATCH restored the previous column. A delayed statistics response displayed loading feedback. An unexpected HTML response produced a retry action, and retry restored the issue preview. |
| Deletion | Cancel left the issue visible. Confirmed deletion of both test records returned the dashboard to zero after reload. |

The original client could interpret an unexpected successful response as an empty list. The [API client](../client/src/api/issuesApi.js) now checks the response shape. The [dashboard preview](../client/src/components/DashboardView.jsx) distinguishes loading, failed requests and empty results.

## Phase 6 automated tests

Run on 26 December 2026 on macOS arm64 with Node.js 26.15.1. The final run passed all **40 tests in 6 suites**, with zero failures, cancellations or skips.

## Executed checks

| Command from repository root | Expected | Observed |
|---|---|---|
| `npm test` | All suites execute and exit successfully | 40 passed. First default run took 18.95 s including the binary download. Final cached run took 2.18 s. |
| `npm run lint` | Both ESLint checks exit successfully | Server and client passed with no diagnostics. |
| `npm run build` | Vite produces the production bundle | Passed. Vite 6.4.6 transformed 49 modules and generated HTML, CSS and JavaScript in `client/dist`. |

## API results

[Supertest suite](../server/tests/issues.api.test.js) uses Supertest 7.3.2 and mongodb-memory-server-core 10.4.3. Each test connects only to a new database on a temporary MongoDB 8.0.12 process. The suite disconnects after each case and stops the process at teardown. No production or development records were accessed or changed by the tests.

| Supertest coverage | Tests | Expected | Observed |
|---|---:|---|---|
| Connected health and empty list | 1 | 200 with connected storage and no issues | Connected, empty array, total 0 |
| Create, read and edit | 2 | 201 on creation, public ID, defaults, 200 on read and edit | Trimmed title and defaults matched. A fresh GET returned all edited fields. |
| Status changes | 1 | PATCH changes only status and update time | In Progress, In Review, Done and To Do persisted on subsequent reads. |
| Delete | 1 | 200 with deleted ID, then 404 | Repeated delete and read returned 404. The unrelated issue remained. |
| Missing or invalid title | 1 | 400 with title detail and no writes | Missing, blank, 2-character and 121-character titles rejected. List remained empty. |
| Invalid create and update fields | 5 | 400 with field details and no partial writes | Invalid category, priority, status, oversized description and unknown property rejected. Original record unchanged. |
| GET, PATCH and DELETE IDs | 3 | 400 for malformed IDs, 404 for valid absent IDs | Both malformed forms returned INVALID_ID. Missing records returned NOT_FOUND for all three methods. |
| Query validation | 1 | 400 for invalid filters or sort parameters | All five parameters returned field-specific validation errors. |
| Search and filtering | 2 | Case-insensitive literal search and intersection of filters | Title and description matches, literal `[bug]*`, individual filters, combined filters and empty results matched. |
| Sorting | 1 | Newest first, ascending title and severity order in both directions | Dates, titles and both priority sequences matched. |
| Dashboard | 2 | Zero counts when empty and accurate totals after updates and deletion | One of three done yielded 33%. Open critical fell from 1 to 0. All breakdowns matched. Deletion left two issues and 0% complete. |

The other 20 tests passed across five suites. Two smoke tests verified disconnected health (503) and unknown routes (404). Seven HTTP checks covered malformed JSON, invalid create data, malformed IDs, empty updates, query validation, CORS and unmatched routes. Seven validator tests, one regex test and three error-handler tests verified defaults, input limits, escaping, database errors and production response redaction.

## Findings and fixes

- The previous database test skipped its lifecycle when a separate connection was absent. The default command now runs all 20 isolated Supertest cases and fails if the temporary database cannot start.
- The CORS test failed when the configured frontend used port 4173 because the assertion expected port 5173. Express returned the correct configured origin. The test now uses the configured origin and passed the alternate-port rerun and the full suite.
- The production redaction test printed an intentional simulated exception during successful runs. A test-scoped mock now verifies one log call while keeping the output clean. The test also restores the previous environment state.
- Phase 6 required changes only to tests and their dependencies.

## Submission check on 26 December 2026

A clean source copy installed both lockfiles with `npm ci`. The full suite passed again with 40 tests, zero skips and zero failures in 2.32 seconds. Both lint targets and the Vite build passed. npm warned about the locked ESLint 9 version and install scripts. These warnings did not block installation or the checks.

The browser checks used headless Chrome, the root development scripts, an isolated MongoDB instance and alternate local ports because the original development servers were still running.

| Check | Observed result |
|---|---|
| Seed on empty and populated storage | First invocation inserted 12 issues. The second skipped insertion. |
| Dashboard, board and list | 12 total, 3 in progress, 25% complete, 2 open critical. The board contained 12 cards. Filtering to bugs returned 5 rows. |
| Create and move | Creating a critical bug changed the dashboard to 13 total, 23% complete and 3 open critical. Searching and dragging the new issue to Done changed completion to 31% and open critical to 2. |
| Details and persistence | The filtered list opened the issue details. The new title and updated figures remained after reload. |
| Keyboard and layout | Escape closed the detail and create dialogs. Tab moved from title to description. All three views fit the page width at 1280, 768 and 375 pixels. |
| Browser console | A missing favicon returned 404 on initial load. After linking the existing brand mark as an SVG favicon, the repeated walkthrough logged zero console or page errors. The build included the icon. |

The [screen recording](demo.webm) shows the create, move and refresh workflow. [Dashboard](screenshots/dashboard.png), [board](screenshots/board.png) and [list](screenshots/list.png) captures show the original seed data. Browser checks ran separately from the 40 automated server tests.

## Limitations

The initial run requires access to download MongoDB or an available compatible local binary. The test host must allow loopback ports and subprocesses. The browser check sampled keyboard navigation and viewport widths. It did not include a full accessibility audit, physical mobile devices, concurrent edits or production deployment.
