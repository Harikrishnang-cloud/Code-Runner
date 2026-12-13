const env = require("../config/env.config");
const { EXECUTION_STATUS, ERROR_CATEGORIES } = require("../constants/execution.constants");
const { generateNonce, signPayload } = require("../utils/hmac");
const { AppError } = require("../utils/error-handler");
const logger = require("../utils/logger");

function validateWorkerUrl(rawUrl, isProduction = env.isProduction) {
  if (!rawUrl || typeof rawUrl !== "string") {
    throw new AppError("Worker URL is not configured.", {
      statusCode: 503,
      errorCategory: ERROR_CATEGORIES.DOCKER_UNAVAILABLE
    });
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppError("Invalid worker URL configuration.", {
      statusCode: 500,
      errorCategory: ERROR_CATEGORIES.INTERNAL_ERROR
    });
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new AppError("Worker URL must use HTTP or HTTPS.", {
      statusCode: 500,
      errorCategory: ERROR_CATEGORIES.INTERNAL_ERROR
    });
  }

  if (isProduction && parsed.protocol !== "https:") {
    throw new AppError("Worker URL must use HTTPS in production.", {
      statusCode: 500,
      errorCategory: ERROR_CATEGORIES.INTERNAL_ERROR
    });
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "169.254.169.254" ||
    host.startsWith("169.254.") ||
    host === "100.100.100.200" ||
    host === "metadata.google.internal" ||
    host.startsWith("fe80:") ||
    host.startsWith("fd00:")
  ) {
    throw new AppError("Worker URL points to a blocked metadata address.", {
      statusCode: 400,
      errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
    });
  }

  return parsed.toString().replace(/\/+$/, "");
}

function validateWorkerResponse(data, expectedExecutionId) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Worker returned non-object response");
  }
  if (typeof data.status !== "string" || !Object.values(EXECUTION_STATUS).includes(data.status)) {
    throw new Error("Worker returned invalid execution status");
  }
  if (data.executionId && data.executionId !== expectedExecutionId) {
    throw new Error("Worker returned mismatched executionId");
  }
  return {
    executionId: data.executionId || expectedExecutionId,
    status: data.status,
    output: typeof data.output === "string" ? data.output : "",
    error: typeof data.error === "string" ? data.error : null,
    line: typeof data.line === "number" ? data.line : null,
    exitCode: typeof data.exitCode === "number" ? data.exitCode : null,
    durationMs: typeof data.durationMs === "number" ? data.durationMs : 0
  };
}

class WorkerClient {
  constructor({
    workerUrl = env.workerUrl,
    workerSecret = env.workerSecret,
    timeoutMs = env.workerTimeoutMs,
    isProduction = env.isProduction
  } = {}) {
    this.workerUrl = workerUrl;
    this.workerSecret = workerSecret;
    this.timeoutMs = timeoutMs;
    this.isProduction = isProduction;
  }

  async execute({ executionId, code, language, input = "", requestId = null, abortSignal = null }) {
    const start = process.hrtime.bigint();
    let baseUrl;
    try {
      baseUrl = validateWorkerUrl(this.workerUrl, this.isProduction);
    } catch (err) {
      return {
        executionId,
        status: EXECUTION_STATUS.SANDBOX_UNAVAILABLE,
        output: "",
        error: err.message,
        line: null,
        exitCode: null,
        durationMs: 0
      };
    }

    if (!this.workerSecret || (this.isProduction && this.workerSecret.length < 32)) {
      return {
        executionId,
        status: EXECUTION_STATUS.SANDBOX_UNAVAILABLE,
        output: "",
        error: "Worker authentication secret is not properly configured.",
        line: null,
        exitCode: null,
        durationMs: 0
      };
    }

    const rawBody = JSON.stringify({ executionId, code, language, input });
    const timestamp = String(Date.now());
    const nonce = generateNonce();
    const signature = signPayload({
      secret: this.workerSecret,
      timestamp,
      nonce,
      rawBody
    });

    const controller = new AbortController();
    let timedOut = false;
    let clientCancelled = false;

    const onExternalAbort = () => {
      clientCancelled = true;
      controller.abort();
    };

    if (abortSignal) {
      if (abortSignal.aborted) {
        return {
          executionId,
          status: EXECUTION_STATUS.CANCELLED,
          output: "",
          error: "Execution cancelled.",
          line: null,
          exitCode: null,
          durationMs: 0
        };
      }
      abortSignal.addEventListener("abort", onExternalAbort, { once: true });
    }

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.timeoutMs);

    try {
      const response = await fetch(`${baseUrl}/internal/v1/execute`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Worker-Timestamp": timestamp,
          "X-Worker-Nonce": nonce,
          "X-Worker-Signature": signature,
          ...(requestId ? { "X-Request-Id": requestId } : {})
        },
        body: rawBody,
        signal: controller.signal
      });

      const data = await response.json().catch(() => null);
      const durationMs = Math.round((Number(process.hrtime.bigint() - start) / 1e6) * 100) / 100;

      if (!response.ok) {
        logger.warn("Worker returned error status", {
          requestId,
          executionId,
          statusCode: response.status
        });
        return {
          executionId,
          status: EXECUTION_STATUS.SANDBOX_UNAVAILABLE,
          output: "",
          error: (data && data.error) || `Worker rejected execution (${response.status}).`,
          line: null,
          exitCode: null,
          durationMs
        };
      }

      return validateWorkerResponse(data, executionId);
    } catch (err) {
      const durationMs = Math.round((Number(process.hrtime.bigint() - start) / 1e6) * 100) / 100;

      if (clientCancelled) {
        return {
          executionId,
          status: EXECUTION_STATUS.CANCELLED,
          output: "",
          error: "Execution cancelled.",
          line: null,
          exitCode: null,
          durationMs
        };
      }

      if (timedOut) {
        return {
          executionId,
          status: EXECUTION_STATUS.TIMEOUT,
          output: "",
          error: `Worker request timed out after ${this.timeoutMs / 1000}s`,
          line: null,
          exitCode: null,
          durationMs
        };
      }

      logger.error("Worker communication failed", {
        requestId,
        executionId,
        error: err
      });

      return {
        executionId,
        status: EXECUTION_STATUS.SANDBOX_UNAVAILABLE,
        output: "",
        error: "Execution worker is currently unavailable.",
        line: null,
        exitCode: null,
        durationMs
      };
    } finally {
      clearTimeout(timer);
      if (abortSignal) {
        abortSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }
}

module.exports = {
  WorkerClient,
  validateWorkerUrl,
  validateWorkerResponse
};
