const { ERROR_CATEGORIES } = require("../constants/execution.constants");
const { AppError } = require("../utils/error-handler");

class ExecutionQueue {
  constructor({ maxConcurrent = 5, maxQueueSize = 20, queueTimeoutMs = 10000 } = {}) {
    this.maxConcurrent = maxConcurrent;
    this.maxQueueSize = maxQueueSize;
    this.queueTimeoutMs = queueTimeoutMs;
    this.activeExecutions = new Map();
    this.waitingQueue = [];
  }

  getStats() {
    return {
      activeCount: this.activeExecutions.size,
      maxConcurrent: this.maxConcurrent,
      queuedCount: this.waitingQueue.length,
      maxQueueSize: this.maxQueueSize
    };
  }

  async run({ executionId, language, abortSignal = null, task }) {
    const abortController = new AbortController();
    const onExternalAbort = () => abortController.abort();

    if (abortSignal) {
      if (abortSignal.aborted) {
        throw new AppError("Execution cancelled.", {
          statusCode: 499,
          errorCategory: ERROR_CATEGORIES.EXECUTION_CANCELLED
        });
      }
      abortSignal.addEventListener("abort", onExternalAbort, { once: true });
    }

    try {
      await this.#acquireSlot(executionId, language, abortController);
      try {
        return await task(abortController.signal);
      } finally {
        this.activeExecutions.delete(executionId);
        this.#drainNext();
      }
    } finally {
      if (abortSignal) {
        abortSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  cancelExecution(executionId) {
    const active = this.activeExecutions.get(executionId);
    if (active) {
      active.abortController.abort();
      return true;
    }

    const idx = this.waitingQueue.findIndex((item) => item.executionId === executionId);
    if (idx !== -1) {
      const [item] = this.waitingQueue.splice(idx, 1);
      item.cancel();
      return true;
    }

    return false;
  }

  cancelAll() {
    while (this.waitingQueue.length > 0) {
      const item = this.waitingQueue.shift();
      item.cancel();
    }
    for (const active of this.activeExecutions.values()) {
      active.abortController.abort();
    }
  }

  #acquireSlot(executionId, language, abortController) {
    if (this.activeExecutions.size < this.maxConcurrent) {
      this.activeExecutions.set(executionId, {
        executionId,
        language,
        startedAt: Date.now(),
        abortController
      });
      return Promise.resolve();
    }

    if (this.waitingQueue.length >= this.maxQueueSize) {
      throw new AppError("Execution queue is full. Please try again shortly.", {
        statusCode: 503,
        errorCategory: ERROR_CATEGORIES.CONCURRENCY_LIMIT
      });
    }

    const signal = abortController.signal;

    return new Promise((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        clearTimeout(timer);
        if (signal) {
          signal.removeEventListener("abort", onAbort);
        }
      };

      const entry = {
        executionId,
        language,
        abortController,
        grant: () => {
          if (settled) return;
          settled = true;
          cleanup();
          this.activeExecutions.set(executionId, {
            executionId,
            language,
            startedAt: Date.now(),
            abortController
          });
          resolve();
        },
        cancel: () => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(
            new AppError("Execution cancelled while queued.", {
              statusCode: 499,
              errorCategory: ERROR_CATEGORIES.EXECUTION_CANCELLED
            })
          );
        }
      };

      const onAbort = () => {
        const idx = this.waitingQueue.indexOf(entry);
        if (idx !== -1) this.waitingQueue.splice(idx, 1);
        entry.cancel();
      };

      if (signal) {
        signal.addEventListener("abort", onAbort, { once: true });
      }

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const idx = this.waitingQueue.indexOf(entry);
        if (idx !== -1) this.waitingQueue.splice(idx, 1);
        if (signal) {
          signal.removeEventListener("abort", onAbort);
        }
        reject(
          new AppError("Execution timed out waiting in queue.", {
            statusCode: 503,
            errorCategory: ERROR_CATEGORIES.CONCURRENCY_LIMIT
          })
        );
      }, this.queueTimeoutMs);

      this.waitingQueue.push(entry);
    });
  }

  #drainNext() {
    if (this.activeExecutions.size >= this.maxConcurrent) return;
    const next = this.waitingQueue.shift();
    if (next) {
      next.grant();
    }
  }
}

module.exports = { ExecutionQueue };
