const crypto = require("crypto");
const workerConfig = require("../config/worker.config");
const validationService = require("../../src/services/validation.service");
const { getExecutor } = require("../../src/executors/executor.factory");
const { SandboxManager } = require("../../src/sandbox/sandbox.manager");
const { ExecutionQueue } = require("../../src/sandbox/execution.queue");
const { ERROR_CATEGORIES } = require("../../src/constants/execution.constants");
const { AppError } = require("../../src/utils/error-handler");
const logger = require("../../src/utils/logger");

const ALLOWED_JOB_FIELDS = new Set(["executionId", "code", "language", "input", "timeoutMs"]);

class WorkerExecutionService {
  constructor(config = workerConfig) {
    this.config = config;
    this.sandboxManager = new SandboxManager({
      maxConcurrent: config.maxConcurrentExecutions
    });
    this.queue = new ExecutionQueue({
      maxConcurrent: config.maxConcurrentExecutions,
      maxQueueSize: config.maxQueueSize,
      queueTimeoutMs: config.queueTimeoutMs
    });
  }

  validateJobPayload(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new AppError("Job payload must be a JSON object.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    for (const key of Object.keys(body)) {
      if (!ALLOWED_JOB_FIELDS.has(key)) {
        throw new AppError(`Disallowed job field: ${key}`, {
          statusCode: 400,
          errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
        });
      }
    }

    const validated = validationService.validateExecutionRequest({
      code: body.code,
      language: body.language,
      input: body.input
    });

    const executionId = body.executionId || crypto.randomUUID();
    if (typeof executionId !== "string" || !/^[a-zA-Z0-9_-]{4,64}$/.test(executionId)) {
      throw new AppError("Invalid executionId.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    let timeoutMs = null;
    if (body.timeoutMs !== undefined && body.timeoutMs !== null) {
      if (!Number.isInteger(body.timeoutMs) || body.timeoutMs <= 0) {
        throw new AppError("timeoutMs must be a positive integer.", {
          statusCode: 400,
          errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
        });
      }
      timeoutMs = body.timeoutMs;
    }

    return {
      executionId,
      code: validated.code,
      language: validated.language,
      input: validated.input,
      timeoutMs
    };
  }

  async executeJob(jobPayload, { requestId, abortSignal = null } = {}) {
    const job = this.validateJobPayload(jobPayload);
    const executor = getExecutor(job.language);

    return this.queue.run({
      executionId: job.executionId,
      language: job.language,
      abortSignal,
      task: async (executionAbortSignal) => {
        logger.info("Worker executing job", {
          requestId,
          executionId: job.executionId,
          language: job.language,
          executionMode: this.config.executionMode
        });

        const result = await executor.execute({
          code: job.code,
          input: job.input,
          executionId: job.executionId,
          sandboxManager: this.sandboxManager,
          executionMode: this.config.executionMode,
          timeoutMs: job.timeoutMs,
          abortSignal: executionAbortSignal
        });

        logger.info("Worker finished job", {
          requestId,
          executionId: job.executionId,
          language: job.language,
          status: result.status,
          durationMs: result.durationMs
        });

        return result;
      }
    });
  }

  cancelAll() {
    this.queue.cancelAll();
  }

  async cleanupAllWorkspaces() {
    return this.sandboxManager.cleanupAllWorkspaces();
  }

  async cleanupStaleWorkspaces() {
    return this.sandboxManager.cleanupStaleWorkspaces();
  }

  getHealth() {
    return {
      status: "ok",
      service: "code-runner-worker",
      executionMode: this.config.executionMode,
      uptimeSeconds: Math.floor(process.uptime()),
      queue: this.queue.getStats()
    };
  }
}

module.exports = { WorkerExecutionService };
