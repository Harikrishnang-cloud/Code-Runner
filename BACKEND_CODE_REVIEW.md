# Backend Code Review — Code Runner

**Stack**: Node.js (CommonJS), Express 5.2.1, `cors` 2.8.5, `dotenv` 17.4.2, `ts-node` 10.9.2, `typescript` 5.9.3.  
**Static Verification**: `tsc --noEmit` (`BACKEND_TSC_OK`), `npm audit --omit=dev` (`0 vulnerabilities`).

---

## 1. Core Server & Middleware
- **`src/server.js`** & **`Server.js`**: Clean HTTP server setup (`0.0.0.0:$PORT`), `listening` event logging, `EADDRINUSE` handling, startup stale-workspace sweep (`cleanupStaleWorkspaces`), and `SIGTERM`/`SIGINT` graceful shutdown (`cancelAll` + `cleanupAllContainers` + `cleanupAllWorkspaces` + 10s force-exit timer).
- **`src/app.js`**: Configures `trust proxy`, disables `x-powered-by`, attaches `requestIdMiddleware`, `securityHeadersMiddleware`, `cors(corsOptions)`, `express.json` size cap, execution rate limiter on `/run` and `/api/v1/executions`, `indexRoutes`, `notFoundHandler`, and `errorHandler`.
- **`src/middlewares/rate-limit.middleware.js`**: In-memory IP window map with `.unref()` cleanup timer. *Limitation*: Process-local only (resets on restart, not shared across replicas).

## 2. Services, Executors & Sandbox
- **`src/services/validation.service.js`**: Validates JSON object body, non-empty `code` (`<= 64 KB`), optional `input` string (`<= 16 KB`), and resolves language aliases (`js`, `ts`, `py`, `c++`).
- **`src/services/execution.service.js`**: Generates `crypto.randomUUID()` `executionId`, runs through `ExecutionQueue` (`maxConcurrent: 5`, `maxQueueSize: 20`, `queueTimeoutMs: 10000`), and dispatches to `WorkerClient` (`EXECUTION_MODE=worker`) or `BaseExecutor`.
- **`src/sandbox/execution.queue.js`**: Synchronous atomic slot reservation in `#acquireSlot`, bounded queue, `queueTimeoutMs`, `AbortSignal` cancellation while queued or active, and `cancelAll()`.
- **`src/sandbox/sandbox.manager.js`**: Per-execution workspace (`sandBox/<executionId>`), path traversal guards, `spawn(..., { shell: false })`, `EPIPE`-safe `stdin` streaming, `close`-event wait (1500ms fallback) before `cleanupWorkspace()`, and bounded exponential backoff retry (`EBUSY`, `EPERM`, `ENOTEMPTY`) with `cleanupInFlight` deduplication and `cleanupMetrics`.
- **`src/sandbox/docker.manager.js` & `container.config.js`**: Hardened Docker args (`-i`, `--rm`, `--network=none`, `--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--user=65534:65534`, `--pids-limit`, `--cpus`, `--memory`, `--memory-swap`, `--ulimit=nofile`, `--ulimit=fsize`, optional `DOCKER_RUNTIME`, `seccomp`, `apparmor`), active container registry, and `forceRemoveContainer`.

## 3. Language Executor Comparison Table

| Language | Implementation | Code Quality | Issues | Verification |
| :--- | :--- | :--- | :--- | :--- |
| **JavaScript** | `javascript.executor.js` (`node`) | Clean | None in local mode | **Runtime-verified** (local + `stdin` + timeout) |
| **TypeScript** | `typescript.executor.js` (`ts-node --transpile-only`) | Clean | Custom `coderunner-ts:20.18.1` image unbuilt | **Runtime-verified locally**; Docker **NOT TESTED** |
| **Python** | `python.executor.js` (`python` / `python3`) | Clean | None in local mode | **Runtime-verified** (local + `stdin` + error line) |
| **C** | `c.executor.js` → `CompiledCStyleExecutor` | Clean (no duplication) | Local `C:\mingw64` missing `stdio.h` | **Code-inspected only**; Docker **NOT TESTED** |
| **C++** | `cpp.executor.js` → `CompiledCStyleExecutor` | Clean (no duplication) | Local `C:\mingw64` missing `wchar.h` | **Code-inspected only**; Docker **NOT TESTED** |
| **PHP** | `php.executor.js` (`<?php\n` auto-prepend) | Clean | Auto-prepend shifts error line by +1 | **Code-inspected only**; Docker **NOT TESTED** |
| **Go** | `go.executor.js` (auto-wraps `package main`) | Clean | Auto-wrap shifts error lines; Docker uses `/tmp` `GOCACHE` | **Code-inspected only**; Docker **NOT TESTED** |
| **Dart** | `dart.executor.js` (auto-wraps `void main()`) | Clean | Auto-wrap shifts error lines | **Code-inspected only**; Docker **NOT TESTED** |

## 4. Worker Architecture (`Backend/worker/`)
- Independently runnable (`npm run worker:start`), binds `127.0.0.1:1730` by default.
- `hmac-auth.middleware.js` validates `X-Worker-Timestamp`, `X-Worker-Nonce`, `X-Worker-Signature` against `req.rawBody` using `crypto.timingSafeEqual`, checks timestamp skew, enforces `>= 32`-char secret in production, and blocks replayed nonces in-memory.
- `worker-execution.service.js` enforces strict `ALLOWED_JOB_FIELDS` (`executionId`, `code`, `language`, `input`, `timeoutMs`)—preventing incoming requests from injecting Docker flags.
- **Single-Instance Limitation**: In-memory `seenNonces` `Map` and `ExecutionQueue` do not synchronize across multiple Worker replicas.
