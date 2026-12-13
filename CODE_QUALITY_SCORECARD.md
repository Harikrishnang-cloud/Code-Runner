# Code Quality Scorecard & Prioritized Roadmap — Code Runner

## 1. Category Ratings

| Category | Score | Weight | Rationale |
|---|---:|---:|---|
| Overall Architecture | 8.0/10 | 12% | Clean Modular Monolith + separate Worker; clear boundaries, zero circular deps. |
| Frontend Architecture | 7.0/10 | 8% | Clean hooks/services/components split, but lacks `ErrorBoundary`, `stdin` UI, and per-language editor state. |
| Frontend Code Quality | 6.5/10 | 8% | ESLint passes with 0 errors; inline styles, noisy 15-min dev toast, and `ruby` enabled in UI despite 400 backend rejection. |
| Backend Architecture | 8.5/10 | 12% | Crisp separation of `server.js`, `app.js`, routes, controllers, services, executors, and sandbox. |
| Backend Code Quality | 8.5/10 | 10% | Consistent CommonJS, `tsc --noEmit` passes, race-safe cleanup, zero duplicated C/C++ logic. |
| API Design | 8.5/10 | 8% | Clean `/api/v1/*` versioning with full metadata alongside 100% compatible legacy `/` and `/run`. |
| Worker Architecture | 8.0/10 | 8% | Strong HMAC raw-body auth, SSRF checks, and field allowlisting; single-instance nonce/queue limits horizontal scaling. |
| Language Executor Design | 8.0/10 | 6% | Clean Strategy + Factory pattern (`BaseExecutor` + `CompiledCStyleExecutor`), though 5/8 languages are unverified live without Docker. |
| Security Architecture | 6.5/10 | 12% | Strong app/process controls (`shell: false`, path guards, HMAC, rate limit), penalized because live Docker/gVisor isolation is unverified. |
| Performance Design | 7.5/10 | 5% | Non-blocking `spawn`, bounded `ExecutionQueue`, output/input caps; `key={language}` remounts Monaco on switch. |
| Scalability | 5.5/10 | 5% | Good for ~10–25 concurrent users on 1 worker; in-memory queue, rate limiter, and nonce store block multi-instance scaling. |
| Maintainability | 8.0/10 | 3% | Clear naming, single-responsibility modules, clean `tsconfig.json` and preflight script (`verify:prod`). |
| Production Readiness | 5.0/10 | 3% | Blocked on live Docker/gVisor verification on Worker host and multi-instance Redis coordination. |

**Weighted Overall Score: 7.5 / 10**

---

## 2. Top 10 Highest-Impact Improvements
1. **Verify Live Docker & gVisor (`runsc`) Execution** on a Linux/Docker Worker host for all 8 languages (`coderunner-ts:20.18.1`, `gcc`, `php`, `golang`, `dart`).
2. **Add Redis-backed Distributed Nonce Store & Job Queue (BullMQ)** when scaling beyond 1 Worker replica.
3. **Add `stdin` `<textarea>` UI** in `EditorPage.jsx` (wiring directly into existing `runCode(language, input)`).
4. **Fix `languageList.jsx` vs Backend Mismatch**: Disable `ruby` in the dropdown until a Ruby executor is implemented.
5. **Add React `ErrorBoundary`** around `EditorPage` / `CodeEditor` to prevent blank-screen crashes on Monaco load failures.
6. **Highlight Error Lines in Monaco** using `data.line` already returned by the Backend.
7. **Preserve Per-Language Editor Code** in `EditorPage.jsx` instead of resetting to `Default_Languages[lang]` on every switch.
8. **Run `npm audit fix` in `Frontend/code-runner/`** to patch the 2 transitive `dompurify` advisories.
9. **Move Rate Limiter to Redis** when running multiple Render API instances.
10. **Remove or Gate the 15-Minute Dev Toast** in `EditorPage.jsx` (`NODE_ENV === "development"` only).
