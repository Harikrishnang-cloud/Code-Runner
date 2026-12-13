# Architecture Diagrams — Code Runner

## 1. Overall System Architecture
```mermaid
flowchart LR
    User["Browser (Monaco Editor)"] -->|HTTPS POST /run| Vercel["Vercel (React 19 + Vite 7)"]
    Vercel -->|API Requests| Render["Render Web Service (Express 5 API)"]
    Render -->|HMAC-SHA256 HTTPS POST /internal/v1/execute| Worker["Private Execution Worker (worker/server.js)"]
    Worker -->|spawn shell:false| Sandbox["Docker / Local Sandbox"]
    Sandbox --> Containers["Ephemeral Containers (network:none, read-only, non-root)"]
```

## 2. Frontend Component & Service Flow
```mermaid
flowchart TD
    App["App.jsx (ToastContainer)"] --> EditorPage["EditorPage.jsx"]
    EditorPage --> LangSel["LanguageSelector (languageList.jsx)"]
    EditorPage --> Timer["TaskTimer.jsx"]
    EditorPage --> Lib["QuestionsLibrary.jsx (Modal)"]
    EditorPage --> Editor["CodeEditor.jsx (Monaco)"]
    EditorPage --> RunBtn["RunButton.jsx"]
    EditorPage --> OutPanel["OutputPanel.jsx"]
    EditorPage --> Hook["useCodeRunner.js"]
    Hook --> Api["CodeRunnerApi.js (fetch + 30s AbortController)"]
```

## 3. Backend Request Lifecycle
```mermaid
flowchart TD
    Req["Incoming HTTP Request"] --> ReqId["requestIdMiddleware"]
    ReqId --> Sec["securityHeadersMiddleware"]
    Sec --> Cors["cors(corsOptions)"]
    Cors --> Json["express.json (size limit)"]
    Json --> Rate["createRateLimiter (/run, /api/v1/executions)"]
    Rate --> Route["index.routes.js"]
    Route --> Val["validation.middleware.js -> ValidationService"]
    Val --> Ctrl["execution.controller.js (AbortController on res.close)"]
    Ctrl --> Svc["ExecutionService -> ExecutionQueue"]
```

## 4. Code Execution Lifecycle (`BaseExecutor`)
```mermaid
flowchart TD
    Start["BaseExecutor.execute()"] --> WS["SandboxManager.createWorkspace(executionId)"]
    WS --> Write["writeSourceFile(execDir, main-id.ext, preparedCode)"]
    Write --> Mode{"executionMode?"}
    Mode -->|worker| WC["WorkerClient.execute()"]
    Mode -->|docker| DM["docker.manager.runInDocker()"]
    Mode -->|local| SM["sandbox.manager.runLocalProcess()"]
    Mode -->|auto| Probe{"Local cmd available?"}
    Probe -->|Yes| SM
    Probe -->|No| DM
    DM --> Wait["Wait for close + forceRemoveContainer on timeout/cancel"]
    SM --> WaitLocal["Wait for close (1500ms fallback)"]
    Wait --> Format["#formatResult + sanitizeOutputText"]
    WaitLocal --> Format
    WC --> Format
    Format --> Clean["finally: await cleanupWorkspace (exponential backoff)"]
```

## 5. Worker Communication & Authentication
```mermaid
sequenceDiagram
    participant API as Render API (WorkerClient)
    participant Auth as Worker HMAC Middleware
    participant WExec as WorkerExecutionService
    API->>API: Sign timestamp.nonce.rawBody (HMAC-SHA256)
    API->>Auth: POST /internal/v1/execute + X-Worker-* headers
    Auth->>Auth: Validate secret, timestamp skew, nonce replay, timingSafeEqual
    Auth->>WExec: Forward validated payload
    WExec->>WExec: Allowlist check -> ExecutionQueue -> BaseExecutor
    WExec-->>API: JSON { executionId, status, output, error, line, exitCode, durationMs }
```

## 6. Error & Cancellation Flow
```mermaid
flowchart TD
    Disconnect["Client disconnect (res.close before writableEnded)"] --> Abort["abortController.abort()"]
    Timeout["Execution timer expires"] --> Kill["child.kill(SIGKILL)"]
    Abort --> Kill
    Kill --> CloseWait["Wait child 'close' (1500ms fallback)"]
    CloseWait --> RmDocker["forceRemoveContainer (if Docker)"]
    RmDocker --> RmWS["cleanupWorkspace (EBUSY/EPERM/ENOTEMPTY retry)"]
    Err["Operational / Unexpected Error"] --> ErrMW["error.middleware.js"]
    ErrMW --> Sanitize["Never expose stack trace or host paths"]
```
