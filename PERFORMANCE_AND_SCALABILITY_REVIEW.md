# Performance and Scalability Review — Code Runner

> **Note**: All automated test folders were removed in an earlier cleanup step; live throughput benchmarks under the current state are **NOT VERIFIED**. This assessment is based on source-code inspection of the queue, worker, process spawning, and frontend rendering.

---

## 1. Current Concurrency & Resource Model
- **Backend API & Worker Queuing**: Both `ExecutionService` and `WorkerExecutionService` use `ExecutionQueue` (`maxConcurrentExecutions: 5`, `maxQueueSize: 20`, `queueTimeoutMs: 10000`).
- **Event Loop**: Child execution is asynchronous (`spawn`), keeping the Express event loop responsive for `/api/v1/health` and other requests.
- **Memory & Disk**: Bounded by `64 KB` code, `16 KB` stdin, `64 KB` stdout/stderr, and `cleanupWorkspace` with exponential backoff + startup `cleanupStaleWorkspaces()`.
- **Logging Overhead**: JSON `console.log` per request and execution start/finish is synchronous stdout I/O—low overhead at small scale, potential bottleneck at high RPS.
- **Frontend & Monaco**: Monaco Editor (`316.60 kB` gzipped `100.95 kB` bundle) loads cleanly; `key={language}` on `<Editor>` remounts Monaco on every language switch, which is heavier than updating the model language in place.

---

## 2. Scalability Readiness Assessment

| Scale Target | Readiness | Bottleneck / Behavior |
| :--- | :--- | :--- |
| **10 concurrent users** | **Ready** (with Docker Worker) | Fits comfortably within `maxConcurrent: 5` + `maxQueueSize: 20` (`25` total in-flight/queued). |
| **100 concurrent users** | **Partially Ready / Degraded** | Single Worker (`5` concurrent + `20` queued) rejects requests beyond `25` with `503 CONCURRENCY_LIMIT` and `10s` queue timeouts. |
| **1,000 concurrent users** | **Not Ready** | Requires horizontal Worker scaling, async job submission (`202 Accepted` + polling/WebSockets), and Redis + BullMQ. |
| **Multiple API instances** | **Partially Ready** | Stateless execution forwarding works, except per-IP `rate-limit.middleware.js` is in-memory per instance (needs Redis store). |
| **Multiple Worker instances** | **Not Ready** | In-memory `seenNonces` replay protection and local `ExecutionQueue` are per-process; requires Redis `SET NX EX` and a shared job queue. |
