# Security Review Report — Code Runner

## 1. Layered Security Assessment

### Layer 1: Application-Level Security (Code-Inspected & Runtime-Verified Locally)
- **Input Validation**: `ValidationService` enforces JSON object bodies, `<= 64 KB` code, `<= 16 KB` UTF-8 `input`, and language allowlisting.
- **Rate Limiting & Payload Caps**: Per-IP rate limiter (`60 req / 60s` default) on `/run` and `/api/v1/executions`, plus `express.json` byte cap (`80 KB`).
- **CORS & Security Headers**: Strict `CORS_ORIGINS` allowlist in production (`403` otherwise); `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `HSTS` in production, `x-powered-by` disabled.
- **Worker Auth & SSRF**: HMAC-SHA256 over `${timestamp}.${nonce}.${rawBody}` with `crypto.timingSafeEqual`, `30s` timestamp skew check, nonce replay map, `>= 32`-char secret in production, `https:` enforcement in production, and metadata IP blocklist (`169.254.*`, `100.100.100.200`, `metadata.google.internal`, `fe80:`, `fd00:`).
- **Logging & Error Sanitization**: `logger.js` redacts `code`, `password`, `token`, `secret`, `authorization`, `apikey`; `sanitizeOutputText` strips host filesystem paths from both `stdout` and `stderr`; `error.middleware.js` hides internal stack traces on `500`s.

### Layer 2: Process-Level Restrictions (Code-Inspected)
- `spawn(..., { shell: false })` everywhere—eliminating shell/command injection.
- Per-execution UUID workspace (`sandBox/<executionId>`) with `path.resolve` prefix checks preventing path traversal.
- Streaming output byte cap (`64 KB`) and execution timeouts (`4s`–`15s` default, `30s` max).

### Layer 3: Container-Level Isolation (**DEFERRED / NOT VERIFIED**)
- `container.config.js` configures `--network=none`, `--read-only`, `--cap-drop=ALL`, `--security-opt=no-new-privileges:true`, `--user=65534:65534`, `--pids-limit=64`, `--cpus=0.5`, `--memory=128m`, `--memory-swap=128m`, `--ulimit=nofile=64:64`, `--ulimit=fsize=1048576:1048576`, and `:ro` `/app` mount.
- **Verification Status**: **DEFERRED / NOT VERIFIED** (Docker Desktop daemon unavailable).

### Layer 4: Strong Kernel/VM Sandbox Isolation (**DEFERRED / NOT VERIFIED**)
- `DOCKER_RUNTIME` (`runsc` / gVisor) is supported in configuration, but **neither gVisor nor Firecracker is installed or verified**.
- **Critical Conclusion**: This platform is **NOT safe for unrestricted public untrusted-code execution** until container isolation (Layer 3) and strong kernel/VM isolation (Layer 4: gVisor/Firecracker) are deployed and verified live.

## 2. Prioritized Security Findings
- **[SEC-01 | CRITICAL (Production Blocker)]** Live Docker & gVisor/Firecracker isolation is **unverified**. Standard `runc` containers share the host kernel.
- **[SEC-02 | HIGH (Multi-Worker Blocker)]** `seenNonces` in `worker/middleware/hmac-auth.middleware.js` is process-local; replay attacks succeed across multiple worker replicas.
- **[SEC-03 | MEDIUM]** `Frontend/code-runner` has 2 transitive `dompurify` advisories (`1 moderate`, `1 high`) via `monaco-editor`.
- **[SEC-04 | MEDIUM]** `rate-limit.middleware.js` is in-memory and resets on Render restart / is not shared across API replicas.
- **[SEC-05 | LOW]** `worker.client.js` does not validate DNS resolution of `WORKER_URL` against private RFC1918 ranges (acceptable for static env-configured URLs, risky if ever user-supplied).
