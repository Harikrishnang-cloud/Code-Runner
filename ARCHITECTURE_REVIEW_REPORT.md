# Architecture Review Report — Code Runner

## 1. Executive Summary
Code Runner is a full-stack online code execution platform composed of a **React 19 + Vite 7** SPA (`Frontend/code-runner/`), an **Express 5** Modular Monolith API (`Backend/src/`), and an isolated **Private Execution Worker** (`Backend/worker/`).  
The backend architecture is well-structured with clear separation of concerns (routes → controllers → services → queue/executors → sandbox), strong application-level security controls, and backward compatibility (`GET /`, `POST /run`) alongside versioned endpoints (`/api/v1/*`).  
The primary architectural gaps are: (1) **unverified live Docker/gVisor container execution** (Docker daemon unavailable during assessment), (2) **single-instance in-memory queue and replay-nonce store** limiting horizontal worker scaling, and (3) **missing frontend `stdin` UI** despite backend/API-service support.

## 2. Project Structure Evaluation
- **Backend (`Backend/`)**:
  - `src/config/`, `src/constants/`, `src/utils/`, `src/middlewares/`, `src/routes/`, `src/controllers/`, `src/services/`, `src/executors/`, `src/sandbox/`, `src/app.js`, `src/server.js`.
  - `worker/` (`config/`, `middleware/`, `routes/`, `controllers/`, `services/`, `app.js`, `server.js`) reuses `src/executors/`, `src/sandbox/`, and `src/utils/` without duplicating execution logic.
  - `scripts/verify-prod-config.js`, `render.yaml`, `Dockerfile`, `docker-compose.worker.yml`, `docker/runners/Dockerfile.typescript`.
- **Frontend (`Frontend/code-runner/`)**:
  - `src/pages/EditorPage.jsx`, `src/hooks/useCodeRunner.js`, `src/services/CodeRunnerApi.js`, `src/components/*`.
- **Dependency Direction**: Cleanly layered (`routes` → `controllers` → `services` → `executors`/`sandbox`). Zero circular dependencies observed.
- **Residual Entrypoint**: `Backend/Server.js` delegates directly to `src/server.js` for backward compatibility.

## 3. Verified vs. Unverified Architecture
- **Verified by Static Inspection & Runtime**: `src/app.js` / `src/server.js` separation, `tsc --noEmit` (`BACKEND_TSC_OK`), `Frontend` `npm run lint` + `npm run build` (`1.06s`), `GET /`, `GET /api/v1/health`, `GET /api/v1/languages`, `POST /run` & `POST /api/v1/executions` for JS, TS, Python (with `stdin` & error line parsing).
- **Deferred / Not Verified**: Live Docker container execution (`node:20.18.1-alpine`, `coderunner-ts:20.18.1`, `python:3.12.8-alpine`, `gcc:13.3.0`, `php:8.3.14-cli-alpine`, `golang:1.22.10-alpine`, `dart:3.5.4-sdk`), gVisor (`runsc`), and Firecracker isolation.

## 4. Prioritized Architectural Findings
- **[ARCH-01 | HIGH]** Single-instance `ExecutionQueue` (`src/sandbox/execution.queue.js`) and in-memory `seenNonces` (`worker/middleware/hmac-auth.middleware.js`) prevent horizontal scaling across multiple Worker replicas without Redis. *(Production multi-worker blocker)*
- **[ARCH-02 | MEDIUM]** `Frontend/code-runner/src/pages/EditorPage.jsx` lacks a `stdin` input field, leaving `CodeRunnerApi.js` `input` parameter unused in the UI. *(Non-blocker)*
- **[ARCH-03 | LOW]** `Backend/Server.js` duplicates `src/server.js` as a legacy shim. *(Non-blocker)*
