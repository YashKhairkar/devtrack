# DevTrack — Developer Issue Management Workspace

**Frigga Cloud · Software Developer Intern assessment**

DevTrack is a single-workspace MERN application for tracking bugs, feature requests and engineering tasks. A developer can log a critical bug, move it through review, and see whether the fix changed the team's open critical count.

[Local setup](#local-setup) · [Screenshots](#screenshots-and-demonstration) · [23-second demo](docs/demo.webm) · [REST API](#rest-api) · [Test results](docs/test-results.md) · [Code0 record](docs/code0-experience.md)

![DevTrack dashboard showing 12 sample issues, 25% completed and two open critical issues](docs/screenshots/dashboard.png)

## Problem and objectives

When reports live in chat threads and spreadsheets, a team can lose track of what still needs attention. DevTrack keeps the description, severity and status of each issue together. The main objectives are to make urgent work easy to find, let developers update status from more than one view and keep progress counts consistent with saved data.

## Implemented features

| Workflow | What the application does |
|---|---|
| Capture and maintain issues | Create, inspect and edit issues. Validate input in the browser and API. Ask for confirmation before deletion. |
| Track status | Move cards between To Do, In Progress, In Review and Done. Drag a card or use the status selector. Failed status updates restore the previous list and show an error. |
| Find work | Search titles and descriptions, combine category, priority and status filters, and sort results in either direction. The board and list share these controls. |
| Review progress | Show total issues, in-progress count, completion percentage, open critical count and distributions by status, category and priority. Metrics cover the whole workspace even when the issue preview is filtered. |
| Work on smaller screens | The list switches from a table to cards. The board stacks columns at narrower widths. Issue details include the full ID and timestamps. |
| Recover from errors | Show loading and empty states, field errors, notifications and retry controls. The desktop sidebar indicates API and database health. |

## Local setup

### 1. Install the prerequisites

- Install [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/en/download) with npm. Use Node.js 22 or newer and npm 10 or newer for this walkthrough. The verified setup used Node.js 26.15.1 and npm 11.21.3 on macOS arm64.
- For the app, choose **local MongoDB** or **MongoDB Atlas** in step 3. The automated tests start a separate temporary MongoDB process.
- Use a modern browser and a terminal running Bash or Zsh. On Windows, Git Bash supports the commands below.

Open a new terminal and check that all three commands print version numbers.

```sh
git --version
node --version
npm --version
```

### 2. Clone the repository and install both packages

On the GitHub repository page, select **Code → HTTPS** and copy the clone URL. Run this command in the directory where you want to keep the project. Paste the URL when prompted and press Enter.

```sh
printf 'GitHub HTTPS clone URL: ' && read -r repo_url && git clone "$repo_url" DevTrack && cd DevTrack
```

Run the remaining commands from the `DevTrack` directory. Each application has its own lockfile. The root package only supplies scripts.

```sh
npm --prefix server ci
npm --prefix client ci
cp -n server/.env.example server/.env
cp -n client/.env.example client/.env
```

The copy commands preserve existing local files. Keep both `.env` files private. To run only the [automated checks](#testing-and-debugging), skip the database setup and server startup.

### 3. Connect one database

**Option A — Local MongoDB.** Install [MongoDB Community Server](https://www.mongodb.com/docs/manual/administration/install-community/) and start its service using the instructions for your operating system. The example configuration connects to `mongodb://127.0.0.1:27017/devtrack`. No manual database creation is needed.

If you installed the `mongod` executable on your PATH and no MongoDB service is running, you can start a local instance in a separate terminal. Leave this terminal running.

```sh
mkdir -p "$HOME/devtrack-data"
mongod --dbpath "$HOME/devtrack-data" --bind_ip 127.0.0.1 --port 27017
```

**Option B — MongoDB Atlas.** Follow the [Atlas driver connection guide](https://www.mongodb.com/docs/atlas/driver-connection/) for a running cluster.

1. Create a database user with read and write access to `devtrack` and add your current IP address to the project IP access list.
2. Choose **Connect → Drivers → Node.js** and copy the connection string.
3. In `server/.env`, replace only the value of `MONGODB_URI`. Fill in the database user's credentials and set the database name to `devtrack` between the host's slash and the query string. Keep the supplied connection options. Follow the [Atlas connection troubleshooting guide](https://www.mongodb.com/docs/atlas/troubleshoot-connection/) for special characters in credentials.

### Environment variables

| File | Variable | Example value | Purpose |
|---|---|---|---|
| [server/.env](server/.env.example) | `MONGODB_URI` | `mongodb://127.0.0.1:27017/devtrack` | Required application database connection |
| Server | `PORT` | `5001` | Express listening port |
| Server | `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origin for CORS |
| Server | `NODE_ENV` | `development` | In production the seed script refuses to run and the API hides internal error messages |
| [client/.env](client/.env.example) | `VITE_API_BASE_URL` | `/api` | Prefix for browser requests |
| Client | `VITE_DEV_PROXY_TARGET` | `http://localhost:5001` | Vite development proxy destination |

Keep database credentials on the server. Treat all `VITE_` values as public. The examples use **5001** together. Express and the Vite proxy default to 5000 when the port overrides are absent.

### 4. Load sample data and start DevTrack

**Optional sample data.** With MongoDB ready, run this once in the project root to reproduce the screenshots.

```sh
npm run seed
```

The script inserts 12 samples when the configured issues collection is empty. It skips a populated collection. The separate reset script deletes existing issues and is unnecessary for setup.

**Terminal 1 — Backend.** Start Express and leave it running. It connects to MongoDB before listening for requests.

```sh
npm run dev:server
```

**Terminal 2 — Frontend.** Open a second terminal in the same `DevTrack` directory and leave Vite running.

```sh
npm run dev:client
```

Open [http://localhost:5173](http://localhost:5173) or the local URL Vite prints. A freshly seeded dashboard shows 12 issues. An empty workspace is expected if you skipped seeding. Stop each process with Ctrl+C.

### Troubleshooting

| Symptom | What to check |
|---|---|
| `npm` or `node` missing, or an unsupported engine warning | Install Node.js with npm, reopen the terminal and repeat the version checks. |
| Missing `package.json`, script or module | Open the project root containing both `client` and `server`. Run both `npm ci` commands in step 2. |
| Missing database URI or connection refused on port 27017 | Confirm `server/.env` exists and the local MongoDB service is running. Restart Express after editing the file. |
| Atlas authentication failure or timeout | Check the database user, encoded credentials, cluster availability and current IP access entry. |
| `EADDRINUSE` or Vite selects another port | Free the occupied port or match `PORT` to the port in `VITE_DEV_PROXY_TARGET`. Set `CLIENT_ORIGIN` to the actual Vite URL without a trailing slash. Restart both processes. |
| Dashboard says the API is unreachable | Check [Express health](http://localhost:5001/api/health) and [health through Vite](http://localhost:5173/api/health). Both should show `ok` and `connected`. If only Express works, check the client proxy target and restart Vite. |
| MongoDB download fails during tests | Allow the first download or point `MONGOMS_SYSTEM_BINARY` at a compatible local `mongod` executable. See [test requirements](#testing-and-debugging). |

## Screenshots and demonstration

[Watch the 23-second demo](docs/demo.webm) or open the [dashboard screenshot](docs/screenshots/dashboard.png) at full size. The recording and application screenshots use sample issues from the seed script in an isolated MongoDB instance.

| [Kanban board](docs/screenshots/board.png) | [Issue list](docs/screenshots/list.png) |
|---|---|
| [![Twelve sample cards in four status columns](docs/screenshots/board.png)](docs/screenshots/board.png) | [![Five bugs ordered by priority severity](docs/screenshots/list.png)](docs/screenshots/list.png) |

The [Code0 architecture review screenshot](docs/screenshots/code0-1.jpeg) shows the early scaffold. See the [review notes](docs/code0-experience.md#1-architecture-review) for what changed.

### Reproduce the demo

1. Start with a freshly seeded workspace. The dashboard shows **12 total**, **25% completed** and **2 open critical**.
2. Select **New Issue**, enter `Fix clipped labels on mobile`, choose **Bug** and **Critical**, then create it. The total becomes 13 and open critical increases to 3.
3. Open **Kanban Board**, search for `clipped` and move the card to **Done**. Use drag-and-drop or its status selector.
4. Open **Issue List** and select the title to inspect the saved status. Clear the filters, return to **Dashboard** and refresh. Four of 13 issues are complete, so the dashboard shows **31% completed** and **2 open critical**.

## Technologies and architecture

| Layer | Implementation |
|---|---|
| UI | React 19, Vite 6, JavaScript ES modules, CSS, native Fetch and HTML drag-and-drop |
| API | Node.js, Express 4, CORS, dotenv |
| Storage | MongoDB, Mongoose 8, aggregation pipelines |
| Verification | Node test runner, Supertest, mongodb-memory-server-core, ESLint |

```mermaid
flowchart LR
    UI["React dashboard, board and list"] --> Hook["useIssuesWorkspace"]
    Hook --> HTTP["Fetch client"]
    HTTP -->|"/api via Vite in development"| API["Express routes"]
    API --> Validate["ID checks, controllers and validation"]
    Validate --> Service["Issue service"]
    Service --> Model["Mongoose Issue model"]
    Model --> DB[("MongoDB issues")]
```

The app factory and server startup are separate. Supertest can exercise Express with its own database without starting the development server. See [architecture and API contracts](docs/architecture.md) for the detailed request flow, example responses and indexes.

### Folder structure

```text
DevTrack/
├── package.json                 Root commands
├── client/
│   ├── public/                  Static assets
│   ├── src/
│   │   ├── api/                 Fetch wrapper
│   │   ├── components/          Views, forms, dialogs and shared controls
│   │   ├── hooks/               Workspace state and search debounce
│   │   ├── constants/           Issue options and limits
│   │   ├── styles/              Design tokens and responsive CSS
│   │   └── utils/               Validation and formatting
│   └── vite.config.js           Development proxy
├── server/
│   ├── src/
│   │   ├── app.js, server.js    Express factory and process startup
│   │   ├── config/, constants/  Connection, settings and domain values
│   │   ├── routes/, controllers/, middleware/, validators/
│   │   ├── services/, models/   MongoDB operations and schema
│   │   └── scripts/, utils/     Sample data and helpers
│   └── tests/                   API, HTTP boundary and validation tests
└── docs/                        Specifications, tests, screenshots and recording
```

## Database schema

The [Issue model](server/src/models/Issue.js) uses the `issues` collection. Only the title is required from the caller on creation.

| Field | Type | Rules |
|---|---|---|
| `_id` | ObjectId | Generated by MongoDB tooling and returned as a 24-character hexadecimal `id` |
| `title` | String | Trimmed, 3–120 characters |
| `description` | String | Trimmed, up to 2,000 characters, defaults to an empty string |
| `category` | String | `bug`, `feature` or `task` (default) |
| `priority` | String | `low`, `medium` (default), `high` or `critical` |
| `status` | String | `todo` (default), `in_progress`, `in_review` or `done` |
| `createdAt`, `updatedAt` | Date | Maintained by Mongoose and returned as ISO timestamps |

Indexes cover the combination of status and priority, category, and descending creation time. The UI's short `DT-` label is for display. API requests use the full ID shown in the details dialog.

## REST API

The examples use the Express URL from the templates. Send JSON for POST and PATCH requests.

| Method | Path | Result |
|---|---|---|
| GET | `/api/health` | 200 with status, database state and timestamp, or 503 when degraded |
| GET | `/api/issues` | 200 with a `data` array and `meta.total` for the matching issues |
| GET | `/api/issues/stats` | 200 with `total`, `completionRate`, `openCritical`, `byStatus`, `byCategory` and `byPriority` under `data` |
| GET | `/api/issues/:id` | 200 with one issue under `data` |
| POST | `/api/issues` | 201 with the created issue under `data` |
| PATCH | `/api/issues/:id` | 200 with the updated issue under `data` |
| DELETE | `/api/issues/:id` | 200 with `data.id` and a confirmation message |

POST and PATCH accept only `title`, `description`, `category`, `priority` and `status`. PATCH requires at least one field. For example, sending `{"status":"done"}` updates only the workflow status and modification time.

```sh
curl http://localhost:5001/api/health
curl 'http://localhost:5001/api/issues?category=bug&priority=critical&sortBy=updatedAt&order=desc'
curl http://localhost:5001/api/issues/stats
```

The list endpoint accepts a literal, case-insensitive `search` of up to 100 characters across title and description. It combines `status`, `category` and `priority` filters with AND. Use `sortBy` with `createdAt`, `updatedAt`, `title`, `priority`, `status` or `category`. The default is `createdAt` with `order=desc`. Use `order=asc` to reverse it.

Issue errors include `error.code`, `error.message` and a `details` array. Invalid fields, malformed JSON and malformed IDs return 400. A valid ID with no matching issue returns 404. For example, a POST with an empty object returns 400.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "title", "message": "Title is required" }]
  }
}
```

## Testing and debugging

**Personal verification.** I manually created, read, updated and deleted issues through the React frontend. All four operations worked correctly.

**Codex-assisted verification.** Codex checked HTTP responses, persistence after reload and restart, validation and error recovery. The automated results below are separate from my manual walkthrough.

Run these checks from the root after installing both packages. They work without the application servers or a development database.

```sh
npm test
npm run lint
npm run build
```

| Check | Verified on 26 December 2026 |
|---|---|
| Server tests | **40 passed across 6 suites**, 0 failed, 0 skipped. Includes 20 Supertest cases against disposable MongoDB. |
| ESLint | Client and server passed. |
| Production build | Vite transformed 49 modules and wrote `client/dist`. |

The first test run downloads MongoDB 8.0.12 unless it is cached or `MONGOMS_SYSTEM_BINARY` points to a compatible local executable. Allow local ports and subprocesses. Tests use a new database per integration case. The production build contains frontend assets only. A deployed site needs a separate API and a reverse proxy for `/api`, or a configured API base URL and matching CORS origin.

The [test plan](docs/test-plan.md) lists the API scenarios and manual checklist. The [results and debugging notes](docs/test-results.md) distinguish automated tests from browser checks and document the fixes.

## Engineering decisions

- **One query for the board and list.** Both views use the same React hook, so switching views retains filters and ordering. Search waits 300 ms after typing. A successful write refreshes both issues and statistics.
- **Severity ordering on the server.** A MongoDB aggregation maps priorities to numeric ranks. Descending priority always puts critical issues above high, medium and low.
- **One aggregation for the dashboard.** MongoDB computes all breakdowns with `$facet`. The service fills missing groups with zero and rounds the completion percentage. A completed critical issue leaves the open critical count.
- **Two ways to change status.** Native dragging supports desktop use and a select field supports keyboard and touch input. Moving cards changes status only.

## AI-Assisted Development

- **Google Antigravity with Gemini Helium** supported the initial planning and implementation of the MERN project, including the Express backend, MongoDB model and React views.
- **Code0** reviewed the repository at different stages. It compared the plans with the code, traced requests and identified gaps in validation coverage, testing and setup. Its conversations were read-only reviews.
- **Codex** ran the full stack, reproduced browser failures, improved API response handling and dashboard recovery, added isolated Supertest coverage, and prepared the setup guide, screenshots and recording. It also checked Code0’s findings against the current source.

| Code0 activity | Main finding and current outcome |
|---|---|
| [1. Architecture review](docs/code0-experience.md#1-architecture-review) | The early scaffold lacked issue management. The current client separates workspace state, HTTP calls and views. |
| [2. Backend validation](docs/code0-experience.md#2-backend-validation) | Malformed IDs and missing records follow different error paths. Tests now check both across GET, PATCH and DELETE. |
| [3. Create Issue trace](docs/code0-experience.md#3-create-issue-trace) | My manual frontend test confirmed issue creation. Codex separately verified the POST response, dashboard refresh and persistence after reload. |
| [4. Test coverage and debugging](docs/code0-experience.md#4-test-coverage-and-debugging) | The early tests missed successful database writes. The current suite includes 20 MongoDB-backed cases. |
| [5. Submission review](docs/code0-experience.md#5-submission-review) | The server template was missing. Both example files now agree on the API port and the setup guide explains the fallback. |

The [Code0 experience record](docs/code0-experience.md) includes the five original prompts, relevant functions, verification evidence, corrections and recommendations that remain open.

## Known limitations and future improvements

- This is a single workspace without authentication or role checks. Use a trusted local environment. Add authentication and project boundaries before shared public hosting.
- Queries return all matches. Larger workspaces would benefit from pagination, indexed search and measured query performance.
- Another browser's changes appear on the next fetch. Multi-user editing would need conflict handling and a refresh or event strategy.
- The browser walkthrough covers selected flows in Chrome. Automated browser regression tests, broader keyboard and screen-reader checks, and physical device testing remain future work.

Further reading includes the [requirements and acceptance criteria](docs/requirements.md) and [implementation plan](docs/implementation-plan.md).
