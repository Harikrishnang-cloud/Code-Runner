const crypto = require("crypto");
const env = require("../config/env.config");
const { EXECUTION_MODES } = require("../constants/execution.constants");
const { getExecutor } = require("../executors/executor.factory");
const { SandboxManager } = require("../sandbox/sandbox.manager");
const { ExecutionQueue } = require("../sandbox/execution.queue");
const { WorkerClient } = require("../sandbox/worker.client");
const logger = require("../utils/logger");

class ExecutionService {
  constructor({
    sandboxManager = new SandboxManager(),
    queue = new ExecutionQueue({
      maxConcurrent: env.maxConcurrentExecutions,
      maxQueueSize: env.maxQueueSize,
      queueTimeoutMs: env.queueTimeoutMs
    }),
    workerClient = new WorkerClient()
  } = {}) {
    this.sandboxManager = sandboxManager;
    this.queue = queue;
    this.workerClient = workerClient;
  }

  async executeCode({ code, language, input = "", requestId, abortSignal = null }) {
    const executionId = crypto.randomUUID();
    const executor = getExecutor(language);

    return this.queue.run({
      executionId,
      language,
      abortSignal,
      task: async (executionAbortSignal) => {
        logger.info("Code execution started", {
          requestId,
          executionId,
          language,
          executionMode: env.executionMode,
          hasInput: Boolean(input)
        });

        let result;
        if (env.executionMode === EXECUTION_MODES.WORKER) {
          result = await this.workerClient.execute({
            executionId,
            code,
            language,
            input,
            requestId,
            abortSignal: executionAbortSignal
          });
        } else {
          result = await executor.execute({
            code,
            input,
            executionId,
            sandboxManager: this.sandboxManager,
            executionMode: env.executionMode,
            abortSignal: executionAbortSignal
          });
        }

        logger.info("Code execution finished", {
          requestId,
          executionId,
          language,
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

  getStatus() {
    const stats = this.queue.getStats();
    return {
      activeExecutions: stats.activeCount,
      maxConcurrentExecutions: stats.maxConcurrent,
      queuedExecutions: stats.queuedCount,
      maxQueueSize: stats.maxQueueSize,
      executionMode: env.executionMode
    };
  }
}

module.exports = new ExecutionService();
