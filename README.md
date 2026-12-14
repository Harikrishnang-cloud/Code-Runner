# Code Runner

A browser-based online compiler and multi-language code execution platform built with **React 19**, **Vite 7**, **Monaco Editor**, and a modular **Node.js + Express 5** backend with an isolated **Execution Worker** architecture.

- **Live Website:** https://coderunner.online
- **GitHub Repository:** https://github.com/Harikrishnang-cloud/Code-Runner

---

## 1. Project Overview

**Code Runner** enables students, coding interview candidates, and developers to write, test, and run source code directly from the browser without installing local compilers or SDKs. It combines a Monaco-powered editor, a countdown task timer, a categorized practice problem library, and a modular backend supporting local development execution, hardened Docker container execution, and remote private Worker delegation.

## 2. Project Goals and Objectives

- Provide an accessible online coding workspace for **B.Tech, BCA, and MCA** students, beginners, and interview candidates.
- Maintain a clean, maintainable **Modular Monolith** backend (`Backend/src/`) alongside an independently deployable **Private Execution Worker** (`Backend/worker/`).
- Support both legacy API compatibility (`GET /`, `POST /run`) and versioned REST endpoints (`/api/v1/*`).
- Enforce strong application-level and container-level security boundaries for untrusted code execution.

## 3. Key Features

### Frontend Features (Implemented)
- **Monaco Editor** (`CodeEditor.jsx`): Syntax highlighting, Dark/Light themes (persisted in `localStorage`), toggleable autocomplete suggestions, error-line markers (`setModelMarkers`), and lazy loading.
- **Keyboard Shortcut**: `Ctrl+Enter` (or `Cmd+Enter` on macOS) executes code.
- **Countdown Task Timer** (`TaskTimer.jsx`): Selectable durations (1 min to 1 hour); disables execution when time expires.
- **Practice Problem Library** (`QuestionsLibrary.jsx`): Easy, Medium, and Hard problems with completion checkboxes persisted in `localStorage`.
- **Error Boundary & Toast Notifications**: Global React `ErrorBoundary` and `react-toastify` alerts.
- **Responsive Design & SEO Footer**: Mobile-friendly layout, semantic HTML landmarks, and `Footer.jsx` with social links.

### Backend & Worker Features (Implemented)
- **Versioned & Legacy REST API**: `POST /run`, `GET /`, `GET /api/v1/health`, `GET /api/v1/languages`, `POST /api/v1/executions`.
- **Strategy + Factory Language Executors**: Unified 12-step execution lifecycle in `BaseExecutor`.
- **Custom `stdin` Support**: Validated UTF-8 `input` up to `16 KB` piped safely via `child.stdin` (no shell interpolation). *(Note: Backend API & `CodeRunnerApi.js` support `input`; the current `EditorPage.jsx` UI does not yet render a `stdin` textarea.)*
- **Bounded Concurrency & Cancellation**: `ExecutionQueue` with independent concurrency/queue limits, queue timeouts, and `AbortController` propagation on client disconnect.
- **Race-Safe Workspace Cleanup**: Per-execution UUID directories (`Backend/sandBox/<executionId>`) with exponential backoff retries (`EBUSY`, `EPERM`, `ENOTEMPTY`) and startup stale-workspace sweep.
- **Private Worker & HMAC Auth**: `WorkerClient` → `worker/server.js` authenticated via HMAC-SHA256 (`X-Worker-Timestamp`, `X-Worker-Nonce`, `X-Worker-Signature`), replay protection, and SSRF URL validation.
- **Optional Redis Integration**: Distributed rate limiting and atomic worker nonce deduplication (`SET ... PX ... NX`) via `ioredis` when `REDIS_URL` is configured, with automatic in-memory fallback.

## 4. Supported Programming Languages

| Language | ID / Aliases | Local Mode | Docker Runner Image | Auto-Wrapping Behavior | Runtime Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **JavaScript** | `javascript` (`js`) | `node` | `node:20.18.1-alpine` | None | Verified locally & in Docker |
| **TypeScript** | `typescript` (`ts`) | `ts-node` | `coderunner-ts:20.18.1` | None | Verified locally & in Docker |
| **Python** | `python` (`py`) | `python` / `python3` | `python:3.12.8-alpine` | None | Verified locally & in Docker |
| **C** | `c` | `gcc` | `gcc:13.3.0` | None | Code-inspected (Docker image not pulled/run locally) |
| **C++** | `cpp` (`c++`) | `g++` | `gcc:13.3.0` | None | Code-inspected (Docker image not pulled/run locally) |
| **PHP** | `php` | `php` | `php:8.3.14-cli-alpine` | Prepends `<?php\n` if missing | Code-inspected (Docker image not pulled/run locally) |
| **Go** | `go` | `go run` | `golang:1.22.10-alpine` | Wraps in `package main` if missing | Code-inspected (Docker image not pulled/run locally) |
| **Dart** | `dart` | `dart` | `dart:3.5.4-sdk` | Wraps in `void main()` if missing | Code-inspected (Docker image not pulled/run locally) |

*Note: `Ruby`, `R`, `C#`, and `Java` appear as disabled ("Coming Soon") options in `languageList.jsx` and are not implemented on the backend.*

## 5. Technology Stack

- **Frontend**: React `19.2.0`, Vite `7.2.4`, `@monaco-editor/react` `4.7.0`, `react-modal`, `react-toastify`, `react-tooltip`, ESLint `9`.
- **Backend & Worker**: Node.js (CommonJS), Express `5.2.1`, `cors`, `dotenv`, `ioredis`, `ts-node`, `typescript`.
- **Sandboxing**: Node `child_process.spawn` (`shell: false`), Docker CLI with hardened container flags (`container.config.js`).
- **Hosting / Deployment**: Vercel (Frontend), Render (Backend API), Dedicated Docker/VM Host (Private Worker).

## 6. System Architecture

```mermaid
flowchart LR
    Browser["Browser (React + Monaco Editor)"] -->|HTTPS POST /run| Vercel["Vercel Frontend (coderunner.online)"]
    Vercel -->|CORS + JSON| Render["Render Backend API (Express 5)"]
    Render -->|HMAC-SHA256 + Nonce| Worker["Private Execution Worker (worker/server.js)"]
    Worker -->|spawn shell:false| Docker["Hardened Docker Containers"]
    Render -.->|Optional REDIS_URL| Redis["Redis (Rate Limit & Replay Nonces)"]
    Worker -.->|Optional REDIS_URL| Redis
```

## 7. Complete Project Folder Structure

```text
Code_Runner/
├── Backend/
│   ├── docker/runners/
│   │   └── Dockerfile.typescript          # Custom Node 20 + TypeScript + ts-node image
│   ├── scripts/
│   │   └── verify-prod-config.js          # Production environment preflight validator
│   ├── src/
│   │   ├── config/                        # env.config.js, cors.config.js, security.config.js
│   │   ├── constants/                     # execution.constants.js, languages.js
│   │   ├── controllers/                   # health, language, execution controllers
│   │   ├── executors/                     # base, compiled-c-style, factory, 8 language executors
│   │   ├── middlewares/                   # request-id, rate-limit, validation, error
│   │   ├── routes/                        # index, health, language, execution routes
│   │   ├── sandbox/                       # sandbox.manager, docker.manager, container.config,
│   │   │                                  # resource.limits, execution.queue, worker.client
│   │   ├── services/                      # validation, language, execution services
│   │   ├── utils/                         # logger, response, error-handler, hmac, redis.client
│   │   ├── app.js                         # Express app configuration (no listen)
│   │   └── server.js                      # HTTP server startup, EADDRINUSE, SIGTERM/SIGINT
│   ├── worker/
│   │   ├── config/worker.config.js
│   │   ├── controllers/worker.controller.js
│   │   ├── middleware/hmac-auth.middleware.js
│   │   ├── routes/worker.routes.js
│   │   ├── services/worker-execution.service.js
│   │   ├── app.js
│   │   └── server.js
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── docker-compose.worker.yml
│   ├── render.yaml
│   ├── Server.js                          # Thin compatibility shim -> src/server.js
│   ├── tsconfig.json
│   └── package.json
└── Frontend/code-runner/
    ├── public/
    │   ├── HK_image.jpg
    │   ├── og-image.png                   # 1200x630 Open Graph banner
    │   ├── robots.txt
    │   ├── sitemap.xml
    │   └── llms.txt
    ├── src/
    │   ├── components/
    │   │   ├── AboutSection/AboutSection.jsx
    │   │   ├── CodeEditor/CodeEditor.jsx
    │   │   ├── ErrorBoundary/ErrorBoundary.jsx
    │   │   ├── Footer/Footer.jsx
    │   │   ├── LanguageSelector/languageList.jsx
    │   │   ├── OutputPanel/outputPanel.jsx
    │   │   ├── QuestionsLibrary/QuestionsLibrary.jsx
    │   │   ├── RunButton/RunButton.jsx
    │   │   └── TaskTimer/TaskTimer.jsx
    │   ├── hooks/useCodeRunner.js
    │   ├── pages/EditorPage.jsx
    │   ├── services/CodeRunnerApi.js
    │   ├── utils/analytics.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── eslint.config.js
    ├── vite.config.js
    ├── vercel.json
    └── package.json
```

## 8. Frontend Architecture

- **`src/main.jsx` & `src/App.jsx`**: Initializes optional GA4 (`initAnalytics()`), wraps `<EditorPage />` in `<ErrorBoundary>`, and mounts `<ToastContainer />`.
- **`src/pages/EditorPage.jsx`**: Coordinates editor state, theme persistence (`localStorage`), language switching, countdown timer, Practice Modal, `Ctrl+Enter` shortcut, and lazy-loads `CodeEditor`, `QuestionsLibrary`, and `AboutSection`.
- **`src/hooks/useCodeRunner.js` & `src/services/CodeRunnerApi.js`**: Sends `POST` requests with `{ code, language, input }`, applies a `30s` `AbortController` timeout, handles HTTP `4xx`/`5xx` and network errors, and resolves `VITE_API_URL` / `VITE_BACKENDURL` (auto-appending `/run` when given a base URL).

## 9. Backend Architecture

- **Separation of Concerns**:
  - `src/server.js` manages HTTP binding (`0.0.0.0:$PORT`), `EADDRINUSE`, startup stale-workspace sweep, and graceful `SIGTERM`/`SIGINT` shutdown.
  - `src/app.js` configures `trust proxy`, security headers, CORS, JSON body size limits, rate limiting, routes, 404 handling, and centralized error handling.
  - `src/services/` (`ValidationService`, `LanguageService`, `ExecutionService`) hold business logic; controllers only coordinate request/response and `AbortController` disconnect propagation.

## 10. Code Execution Workflow

1. Client sends `POST /run` or `POST /api/v1/executions` with `{ code, language, input? }`.
2. `validation.middleware.js` validates JSON object structure, `code <= 64 KB`, `input <= 16 KB`, and resolves language aliases.
3. `execution.controller.js` attaches an `AbortController` to `res.on("close")` (cancelling execution if the client disconnects early).
4. `ExecutionService` generates a UUID `executionId` and acquires a slot in `ExecutionQueue` (`maxConcurrent: 5`, `maxQueueSize: 20`, `queueTimeoutMs: 10000`).
5. Execution dispatches by `EXECUTION_MODE`:
   - `worker`: Signs and forwards the job via `WorkerClient` to `POST /internal/v1/execute`.
   - `docker`: Runs inside an ephemeral hardened container via `docker.manager.js`.
   - `local` / `auto`: Uses local runtime if available (`auto` falls back to Docker when local runtime is missing; `production` defaults to `docker` and never falls back to host execution).
6. `BaseExecutor` formats `{ executionId, status, output, error, line, exitCode, durationMs }`, strips host filesystem paths (`sanitizeOutputText`), and cleans up the temporary workspace with exponential backoff retries.

## 11. Worker Architecture

- **Location**: `Backend/worker/` (`npm run worker:start`, default `127.0.0.1:1730`).
- **Authentication**: `hmac-auth.middleware.js` verifies `X-Worker-Timestamp`, `X-Worker-Nonce`, and `X-Worker-Signature` (`HMAC-SHA256` over `${timestamp}.${nonce}.${rawBody}`) using `crypto.timingSafeEqual`, rejects stale timestamps (`> 30s`), and blocks replayed nonces (via Redis `SET NX PX` if `REDIS_URL` is set, otherwise in-memory `Map`).
- **Payload Allowlist**: `WorkerExecutionService` accepts only `executionId`, `code`, `language`, `input`, and `timeoutMs`—rejecting arbitrary Docker flags.

## 12. API Documentation

### Public Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Legacy health check |
| `GET` | `/api/v1/health` | Detailed health + active/queued execution counts |
| `GET` | `/api/v1/languages` | List all 8 supported languages & metadata |
| `POST` | `/run` | Legacy code execution (`{ output }` or `{ error, line }`) |
| `POST` | `/api/v1/executions` | Versioned execution with full metadata |

#### Example: `POST /api/v1/executions`
Request:
```json
{
  "language": "python",
  "code": "import sys\nprint('Hello ' + sys.stdin.read())",
  "input": "World"
}
```
Success Response (`200 OK`):
```json
{
  "output": "Hello World\n",
  "executionId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "success",
  "error": null,
  "line": null,
  "exitCode": 0,
  "durationMs": 142.3,
  "requestId": "9f8c7b6a-..."
}
```
*(Legacy `POST /run` returns `{ "output": "..." }` on success or `{ "error": "...", "line": 2 }` on execution errors.)*

### Internal Worker Endpoints (Authenticated)
- `GET /internal/v1/health` — Worker status & queue metrics.
- `POST /internal/v1/execute` — HMAC-authenticated job execution.

## 13. Security Architecture

- **Application Layer**: Input/stdin size caps (`64 KB` / `16 KB`), per-IP rate limiting, strict production `CORS_ORIGINS`, security headers (`nosniff`, `DENY`, `no-referrer`, HSTS in prod), SSRF metadata IP blocking (`169.254.*`, `100.100.100.200`, `fe80:`, `fd00:`), and log/error path sanitization.
- **Process Layer**: `spawn(..., { shell: false })`, per-execution UUID workspaces, path traversal checks, output byte caps, and execution timeouts.
- **Container Layer (`container.config.js`)**: `--network=none`, `--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--user=65534:65534`, `--pids-limit=64`, `--cpus=0.5`, `--memory=128m`, `--memory-swap=128m`, `--ulimit=nofile=64:64`, `--ulimit=fsize=1048576:1048576`, `:ro` `/app` bind mount, plus optional `DOCKER_RUNTIME` (e.g., `runsc` for gVisor), `DOCKER_SECCOMP_PROFILE`, and `DOCKER_APPARMOR_PROFILE`.
- **Important Security Caveat**: Standard `runc` Docker containers share the host Linux kernel; gVisor (`runsc`) or Firecracker microVMs are recommended before exposing untrusted code execution publicly, and neither gVisor nor Firecracker has been live-verified in this environment.

## 14. Environment Variables and Configuration

### Backend & Worker (`Backend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `1729` | Backend HTTP port |
| `HOST` | `0.0.0.0` | Backend bind address |
| `NODE_ENV` | `development` | `development` or `production` |
| `CORS_ORIGINS` | Localhost in dev; `[]` in prod | Comma-separated allowed frontend origins |
| `EXECUTION_MODE` | `auto` (dev) / `docker` (prod) | `auto`, `docker`, `worker`, or `local` |
| `WORKER_URL` | `""` | Private Worker base URL (`https://` required in prod) |
| `WORKER_SECRET` | `""` | Shared HMAC secret (`>= 32` chars required in prod) |
| `WORKER_PORT` / `WORKER_HOST` | `1730` / `127.0.0.1` | Worker bind port & interface |
| `WORKER_EXECUTION_MODE` | `auto` (dev) / `docker` (prod) | Execution mode inside Worker |
| `WORKER_TIMEOUT_MS` | `20000` | API-to-Worker HTTP timeout |
| `WORKER_REPLAY_WINDOW_MS` | `30000` | HMAC timestamp & nonce replay window |
| `MAX_CODE_SIZE_BYTES` | `65536` | Max source payload (`64 KB`) |
| `MAX_INPUT_SIZE_BYTES` | `16384` | Max `stdin` payload (`16 KB`) |
| `MAX_OUTPUT_SIZE_BYTES` | `65536` | Max combined stdout/stderr (`64 KB`) |
| `MAX_CONCURRENT_EXECUTIONS` | `5` | Max simultaneous executions |
| `MAX_QUEUE_SIZE` | `20` | Max waiting jobs in `ExecutionQueue` |
| `QUEUE_TIMEOUT_MS` | `10000` | Max time a job waits in queue |
| `DOCKER_RUNTIME` | `""` | Optional container runtime (e.g., `runsc`) |
| `REDIS_URL` | `""` | Optional Redis connection URL for rate limit & nonces |

### Frontend (`Frontend/code-runner/.env`)

| Variable | Description |
| :--- | :--- |
| `VITE_BACKENDURL` | Development backend URL (e.g., `http://localhost:1729/run`) |
| `VITE_API_URL` | Production Render backend URL (e.g., `https://code-runner-71td.onrender.com`) |
| `VITE_GA_MEASUREMENT_ID` | Optional Google Analytics 4 measurement ID |
| `VITE_PORTFOLIO_URL`, `VITE_INSTAGRAM_URL`, `VITE_WHATSAPP_URL` | Optional social links displayed in `Footer.jsx` |

## 15. Installation and Setup Guide

```bash
# 1. Clone repository
git clone https://github.com/Harikrishnang-cloud/Code-Runner.git
cd Code-Runner

# 2. Install Backend dependencies
cd Backend
npm install

# 3. Install Frontend dependencies
cd ../Frontend/code-runner
npm install
```

## 16. Local Development Guide

```bash
# Terminal 1 — Start Backend API (port 1729)
cd Backend
npm run dev

# Terminal 2 — Optional: Start Private Worker locally (port 1730)
cd Backend
npm run worker:dev

# Terminal 3 — Start Frontend Dev Server (port 5173)
cd Frontend/code-runner
npm run dev
```

To build the custom TypeScript Docker runner image locally:
```bash
cd Backend
docker build -f docker/runners/Dockerfile.typescript -t coderunner-ts:20.18.1 .
```

## 17. Build and Production Commands

### Backend (`Backend/`)
- `npm start` — Start API server (`node src/server.js`)
- `npm run worker:start` — Start Worker server (`node worker/server.js`)
- `npm run verify:prod` — Validate production environment variables (`scripts/verify-prod-config.js`)
- `.\node_modules\.bin\tsc --noEmit` — Static TypeScript config/JS check (`tsconfig.json`)

### Frontend (`Frontend/code-runner/`)
- `npm run lint` — Run ESLint (`eslint .`)
- `npm run build` — Build production bundle (`vite build` → `dist/`)
- `npm run preview` — Preview built `dist/` locally

## 18. Testing and Validation

- Automated `Backend/tests/` folders were removed during earlier project cleanup, so there is currently no automated test runner script in `package.json`.
- **Verified checks**: Frontend `npm run lint` (`0` errors), Frontend `npm run build`, Backend `tsc --noEmit`, `npm audit --omit=dev` on Backend (`0` vulnerabilities), and live Docker execution for JavaScript, TypeScript, and Python (plus `--network=none`, `--read-only`, and non-root UID `65534`).
- **Not verified at runtime**: Live Docker execution for C, C++, PHP, Go, and Dart; live multi-instance Redis rate limiting/nonce deduplication; live Lighthouse/Core Web Vitals on `https://coderunner.online`.

## 19. Deployment Architecture

- **Frontend (Vercel)**: Configured via `Frontend/code-runner/vercel.json` (SPA rewrites, `www.coderunner.online` → `coderunner.online` 308 redirect, cache headers for `sitemap.xml`, `robots.txt`, `llms.txt`, and `og-image.png`).
- **Backend API (Render)**: Configured via `Backend/render.yaml` (`npm ci --omit=dev`, `npm start`, health check `/api/v1/health`, `EXECUTION_MODE=worker`). Standard Render Web Services do not provide a Docker daemon, so public production execution must delegate to the separate Worker service.
- **Worker (Dedicated VM / Container Host)**: Configured via `Backend/docker-compose.worker.yml` (`WORKER_EXECUTION_MODE=docker`, health check `/internal/v1/health`).

## 20. SEO, AEO, and GEO Implementation

- **Technical SEO**: Canonical `https://coderunner.online/`, Open Graph (`og-image.png` 1200×630), Twitter/X card, `<noscript>` crawler fallback in `index.html`, `public/robots.txt`, `public/sitemap.xml`, and `GTM-MN356ML8` tag.
- **Structured Data**: JSON-LD `@graph` in `index.html` (`Organization`, `Person`, `WebSite`, `WebApplication`, `FAQPage`).
- **AEO & GEO**: Lazy-loaded `AboutSection.jsx` with structured overview, 8-language summary, `#editor` / `#faq` anchor links, 6-question FAQ, and `public/llms.txt`.

## 21. Error Handling

- Validation errors return `400` / `413` with structured `errorCategory` and `requestId`.
- Rate-limit bursts return `429` (`RATE_LIMIT_EXCEEDED`); queue saturation returns `503` (`CONCURRENCY_LIMIT`).
- Execution errors (compile, runtime, timeout, output/memory limit) return `error` and extracted `line` while stripping host filesystem paths (`sanitizeOutputText`).

## 22. Known Limitations and Pending Improvements

- Frontend `EditorPage.jsx` does not yet expose a UI `<textarea>` for custom `stdin` (supported by Backend & `CodeRunnerApi.js`).
- Frontend has 2 transitive `dompurify` advisories inside `monaco-editor` (`npm audit --omit=dev`).
- Live Docker execution for C, C++, PHP, Go, and Dart and gVisor (`runsc`) isolation have not yet been verified on a Linux Worker host.
- Multi-worker horizontal scaling requires `REDIS_URL` to be configured (and BullMQ if async job queuing beyond single-worker capacity is needed).

## 23. Future Development Roadmap

- Expose custom `stdin` input panel in `EditorPage.jsx`.
- Verify all 8 language images and gVisor (`runsc`) on the Linux Worker host.
- Add async job polling (`202 Accepted` + Redis/BullMQ) for high concurrency.
- Add independent AI assistance module (`/api/v1/ai/*`) without coupling to `src/executors/`.
- Implement remaining "Coming Soon" languages (Ruby, R, C#, Java).

## 24. Contributing Guidelines

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Keep Backend modules CommonJS-compatible and run `tsc --noEmit` in `Backend/`.
3. Run `npm run lint` and `npm run build` in `Frontend/code-runner/` before opening a pull request.
4. Never commit `.env` files, secrets, or `sandBox/` artifacts.

## 25. License

- Backend is licensed under the **ISC** license (`Backend/package.json`).
- Author: **Harikrishnan G** ([GitHub](https://github.com/Harikrishnang-cloud) · [LinkedIn](https://www.linkedin.com/in/harikrishnan-g-1315721b7/)).
