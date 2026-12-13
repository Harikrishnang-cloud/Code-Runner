const fs = require("fs");
const path = require("path");
const { execFileSync, spawn } = require("child_process");
const env = require("../config/env.config");
const { ERROR_CATEGORIES } = require("../constants/execution.constants");
const { AppError, sanitizeOutputText } = require("../utils/error-handler");
const logger = require("../utils/logger");
const { RESOURCE_LIMITS } = require("./resource.limits");

const TRANSIENT_FS_ERRORS = new Set(["EBUSY", "EPERM", "ENOTEMPTY"]);

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class SandboxManager {
  constructor({ sandboxRoot = env.sandboxDir } = {}) {
    this.sandboxRoot = path.resolve(sandboxRoot);
    this.activeWorkspaces = new Map();
    this.cleanupInFlight = new Map();
    this.cleanupMetrics = {
      succeeded: 0,
      retried: 0,
      failedPermanent: 0
    };

    if (!fs.existsSync(this.sandboxRoot)) {
      fs.mkdirSync(this.sandboxRoot, { recursive: true });
    }
  }

  getCleanupMetrics() {
    return {
      ...this.cleanupMetrics,
      activeWorkspaces: this.activeWorkspaces.size,
      cleanupInFlight: this.cleanupInFlight.size
    };
  }

  createWorkspace(executionId) {
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(executionId)) {
      throw new AppError("Invalid execution identifier.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    const execDir = path.resolve(this.sandboxRoot, executionId);
    if (!execDir.startsWith(this.sandboxRoot + path.sep)) {
      throw new AppError("Path traversal detected.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    fs.mkdirSync(execDir, { recursive: true });
    this.activeWorkspaces.set(execDir, executionId);
    return execDir;
  }

  writeSourceFile(execDir, fileName, code) {
    if (path.basename(fileName) !== fileName || fileName.includes("..")) {
      throw new AppError("Invalid file name.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    const filePath = path.resolve(execDir, fileName);
    if (!filePath.startsWith(execDir + path.sep)) {
      throw new AppError("Path traversal detected.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    fs.writeFileSync(filePath, code, "utf8");
    return filePath;
  }

  cleanupWorkspace(
    execDir,
    {
      executionId = null,
      maxRetries = 5,
      baseDelayMs = 50,
      maxTotalDurationMs = 3000,
      rmFn = (target) => fs.rmSync(target, { recursive: true, force: true })
    } = {}
  ) {
    if (!execDir || typeof execDir !== "string") {
      return Promise.resolve({ cleaned: false, skipped: true, attempts: 0 });
    }

    const resolved = path.resolve(execDir);
    if (!resolved.startsWith(this.sandboxRoot + path.sep)) {
      logger.warn("Refused cleanup outside sandbox root", { executionId });
      return Promise.resolve({ cleaned: false, rejected: true, attempts: 0 });
    }

    if (this.cleanupInFlight.has(resolved)) {
      return this.cleanupInFlight.get(resolved);
    }

    const trackedId = executionId || this.activeWorkspaces.get(resolved) || null;
    const promise = this.#performCleanupWithRetry(resolved, {
      executionId: trackedId,
      maxRetries,
      baseDelayMs,
      maxTotalDurationMs,
      rmFn
    }).finally(() => {
      this.cleanupInFlight.delete(resolved);
    });

    this.cleanupInFlight.set(resolved, promise);
    return promise;
  }

  async #performCleanupWithRetry(
    resolvedPath,
    { executionId, maxRetries, baseDelayMs, maxTotalDurationMs, rmFn }
  ) {
    if (!fs.existsSync(resolvedPath)) {
      this.activeWorkspaces.delete(resolvedPath);
      this.cleanupMetrics.succeeded += 1;
      return { cleaned: true, skipped: true, attempts: 0 };
    }

    const startTime = Date.now();
    let attempt = 0;

    while (true) {
      attempt += 1;
      try {
        rmFn(resolvedPath);
        this.activeWorkspaces.delete(resolvedPath);
        this.cleanupMetrics.succeeded += 1;
        return { cleaned: true, skipped: false, attempts: attempt };
      } catch (err) {
        const isTransient = TRANSIENT_FS_ERRORS.has(err && err.code);
        const elapsed = Date.now() - startTime;
        const canRetry = isTransient && attempt <= maxRetries && elapsed < maxTotalDurationMs;

        if (!canRetry) {
          this.cleanupMetrics.failedPermanent += 1;
          logger.error("Workspace cleanup failed permanently", {
            executionId,
            errorCategory: "CLEANUP_FAILURE",
            errorCode: err && err.code ? err.code : "UNKNOWN",
            attempts: attempt,
            errorMessage: sanitizeOutputText(err ? err.message : "Cleanup failed", this.sandboxRoot)
          });
          return {
            cleaned: false,
            attempts: attempt,
            errorCode: err && err.code ? err.code : "UNKNOWN"
          };
        }

        this.cleanupMetrics.retried += 1;
        const backoff = Math.min(baseDelayMs * Math.pow(2, attempt - 1), maxTotalDurationMs - elapsed);
        if (backoff > 0) {
          await delay(backoff);
        }
      }
    }
  }

  async cleanupAllWorkspaces() {
    const entries = Array.from(this.activeWorkspaces.entries());
    return Promise.all(
      entries.map(([execDir, executionId]) => this.cleanupWorkspace(execDir, { executionId }))
    );
  }

  async cleanupStaleWorkspaces() {
    if (!fs.existsSync(this.sandboxRoot)) return [];
    const entries = fs.readdirSync(this.sandboxRoot, { withFileTypes: true });
    const dirs = entries.filter((e) => e.isDirectory()).map((e) => path.join(this.sandboxRoot, e.name));
    return Promise.all(
      dirs.map((dir) => this.cleanupWorkspace(dir, { executionId: path.basename(dir) }))
    );
  }

  isCommandAvailable(cmd) {
    try {
      const checker = process.platform === "win32" ? "where" : "which";
      execFileSync(checker, [cmd], { stdio: "ignore", windowsHide: true });
      return true;
    } catch {
      return false;
    }
  }

  runLocalProcess({
    command,
    args,
    cwd,
    input = "",
    timeoutMs = RESOURCE_LIMITS.defaultTimeoutMs,
    maxOutputBytes = RESOURCE_LIMITS.maxOutputBytes,
    abortSignal = null
  }) {
    return new Promise((resolve) => {
      if (abortSignal?.aborted) {
        return resolve({
          exitCode: null,
          stdout: "",
          stderr: "Execution cancelled",
          timedOut: false,
          cancelled: true,
          outputLimitExceeded: false
        });
      }

      const child = spawn(command, args, {
        cwd,
        shell: false,
        windowsHide: true
      });

      if (child.stdin) {
        child.stdin.on("error", () => {
          // Ignore EPIPE when child exits before reading stdin
        });
        try {
          if (typeof input === "string" && input.length > 0) {
            child.stdin.write(input, "utf8");
          }
          child.stdin.end();
        } catch {
          // Ignore closed stream errors
        }
      }

      let stdout = "";
      let stderr = "";
      let outputBytes = 0;
      let outputLimitExceeded = false;
      let timedOut = false;
      let cancelled = false;
      let settled = false;
      let forceResolveTimer = null;

      const finish = (result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        clearTimeout(forceResolveTimer);
        if (abortSignal) {
          abortSignal.removeEventListener("abort", onAbort);
        }
        resolve(result);
      };

      const terminateAndWait = (reason) => {
        if (reason === "timeout") timedOut = true;
        if (reason === "cancel") cancelled = true;
        try {
          child.kill("SIGKILL");
        } catch {
          // Ignore already exited child
        }
        // Wait for child 'close' so OS releases file handles before cleanup,
        // with a short fallback guard in case 'close' does not fire.
        forceResolveTimer = setTimeout(() => {
          finish({
            exitCode: null,
            stdout,
            stderr,
            timedOut,
            cancelled,
            outputLimitExceeded
          });
        }, 1500);
        if (typeof forceResolveTimer.unref === "function") {
          forceResolveTimer.unref();
        }
      };

      const onAbort = () => terminateAndWait("cancel");

      if (abortSignal) {
        abortSignal.addEventListener("abort", onAbort, { once: true });
      }

      const timer = setTimeout(() => terminateAndWait("timeout"), timeoutMs);

      const handleChunk = (chunk, isErr) => {
        outputBytes += chunk.length;
        if (outputBytes > maxOutputBytes) {
          outputLimitExceeded = true;
          terminateAndWait("output_limit");
          return;
        }
        if (isErr) {
          stderr += chunk.toString("utf8");
        } else {
          stdout += chunk.toString("utf8");
        }
      };

      child.stdout.on("data", (chunk) => handleChunk(chunk, false));
      child.stderr.on("data", (chunk) => handleChunk(chunk, true));

      child.on("error", (err) => {
        finish({
          exitCode: 1,
          stdout,
          stderr: err.message,
          timedOut: false,
          cancelled: false,
          outputLimitExceeded: false
        });
      });

      child.on("close", (code) => {
        finish({
          exitCode: timedOut || cancelled || outputLimitExceeded ? null : code,
          stdout,
          stderr,
          timedOut,
          cancelled,
          outputLimitExceeded
        });
      });
    });
  }
}

module.exports = { SandboxManager, TRANSIENT_FS_ERRORS };
