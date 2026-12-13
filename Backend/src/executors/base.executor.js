const path = require("path");
const env = require("../config/env.config");
const { EXECUTION_MODES, EXECUTION_STATUS } = require("../constants/execution.constants");
const { extractErrorLine, sanitizeOutputText } = require("../utils/error-handler");
const { runInDocker } = require("../sandbox/docker.manager");

class BaseExecutor {
  constructor(languageConfig) {
    this.config = languageConfig;
  }

  prepareCode(code) {
    return code;
  }

  getFileName(executionId) {
    return `main-${executionId}${this.config.extension}`;
  }

  getLocalSteps(_fileName, _executionId) {
    return null;
  }

  getDockerSpec(_fileName) {
    return null;
  }

  async execute({
    code,
    input = "",
    executionId,
    sandboxManager,
    executionMode = env.executionMode,
    timeoutMs = null,
    abortSignal = null
  }) {
    const start = process.hrtime.bigint();
    const execDir = sandboxManager.createWorkspace(executionId);
    const fileName = this.getFileName(executionId);
    const preparedCode = this.prepareCode(code);

    sandboxManager.writeSourceFile(execDir, fileName, preparedCode);

    const requestedTimeout = timeoutMs || this.config.timeoutMs;
    const boundedTimeout = Math.min(requestedTimeout, this.config.maxTimeoutMs || env.maxExecutionTimeoutMs);

    try {
      let rawResult;
      let usedDocker = false;

      if (executionMode === EXECUTION_MODES.DOCKER) {
        usedDocker = true;
        rawResult = await this.#runDocker(fileName, executionId, execDir, input, boundedTimeout, abortSignal);
      } else if (executionMode === EXECUTION_MODES.LOCAL) {
        rawResult = await this.#runLocal(fileName, executionId, execDir, sandboxManager, input, boundedTimeout, abortSignal);
      } else if (executionMode === EXECUTION_MODES.WORKER) {
        rawResult = {
          exitCode: 1,
          stdout: "",
          stderr: "Remote execution worker is not configured in this phase.",
          timedOut: false,
          cancelled: false,
          outputLimitExceeded: false,
          memoryLimitExceeded: false,
          dockerError: false,
          workerUnavailable: true
        };
      } else {
        const localSteps = this.getLocalSteps(fileName, executionId);
        const localCommand = localSteps && localSteps[0]?.command;
        const canRunLocally =
          localCommand && (path.isAbsolute(localCommand) || sandboxManager.isCommandAvailable(localCommand));

        if (canRunLocally) {
          rawResult = await this.#runLocal(
            fileName,
            executionId,
            execDir,
            sandboxManager,
            input,
            boundedTimeout,
            abortSignal
          );
        } else {
          usedDocker = true;
          rawResult = await this.#runDocker(fileName, executionId, execDir, input, boundedTimeout, abortSignal);
        }
      }

      const durationMs = Math.round((Number(process.hrtime.bigint() - start) / 1e6) * 100) / 100;
      const effectiveTimeout = usedDocker ? Math.max(boundedTimeout, env.dockerTimeoutMs) : boundedTimeout;
      return this.#formatResult(rawResult, {
        executionId,
        durationMs,
        execDir,
        usedDocker,
        timeoutMs: effectiveTimeout
      });
    } finally {
      await sandboxManager.cleanupWorkspace(execDir, { executionId });
    }
  }

  async #runLocal(fileName, executionId, execDir, sandboxManager, input, timeoutMs, abortSignal) {
    const steps = this.getLocalSteps(fileName, executionId);
    if (!steps || steps.length === 0) {
      return {
        exitCode: 1,
        stdout: "",
        stderr: `Local runtime for '${this.config.id}' is not configured.`,
        timedOut: false,
        cancelled: false,
        outputLimitExceeded: false
      };
    }

    let lastResult = null;
    for (const step of steps) {
      const stepInput = step.stage === "compile" ? "" : input;
      lastResult = await sandboxManager.runLocalProcess({
        command: step.command,
        args: step.args,
        cwd: execDir,
        input: stepInput,
        timeoutMs,
        maxOutputBytes: env.maxOutputSizeBytes,
        abortSignal
      });

      if (lastResult.timedOut || lastResult.cancelled || lastResult.outputLimitExceeded || lastResult.exitCode !== 0) {
        return { ...lastResult, failedStage: step.stage || "runtime" };
      }
    }

    return lastResult;
  }

  async #runDocker(fileName, executionId, execDir, input, timeoutMs, abortSignal) {
    const spec = this.getDockerSpec(fileName);
    if (!spec) {
      return {
        exitCode: 1,
        stdout: "",
        stderr: `Docker execution for '${this.config.id}' is not configured.`,
        timedOut: false,
        cancelled: false,
        outputLimitExceeded: false,
        memoryLimitExceeded: false,
        dockerError: true
      };
    }

    const effectiveTimeout = Math.max(timeoutMs, env.dockerTimeoutMs);
    return runInDocker({
      executionId,
      image: this.config.dockerImage,
      commandArgs: spec.commandArgs,
      execDir,
      input,
      timeoutMs: effectiveTimeout,
      maxOutputBytes: env.maxOutputSizeBytes,
      needsExecTmp: Boolean(spec.needsExecTmp),
      envVars: spec.envVars || {},
      abortSignal
    });
  }

  #formatResult(rawResult, { executionId, durationMs, execDir, usedDocker, timeoutMs }) {
    const exitCode = rawResult.exitCode ?? null;

    if (rawResult.cancelled) {
      return {
        executionId,
        status: EXECUTION_STATUS.CANCELLED,
        output: "",
        error: "Execution cancelled.",
        line: null,
        exitCode,
        durationMs
      };
    }

    if (rawResult.timedOut) {
      return {
        executionId,
        status: EXECUTION_STATUS.TIMEOUT,
        output: "",
        error: `Execution timed out after ${timeoutMs / 1000}s`,
        line: null,
        exitCode,
        durationMs
      };
    }

    if (rawResult.outputLimitExceeded) {
      return {
        executionId,
        status: EXECUTION_STATUS.OUTPUT_LIMIT_EXCEEDED,
        output: "",
        error: "Output size exceeded the maximum allowed limit.",
        line: null,
        exitCode,
        durationMs
      };
    }

    if (rawResult.memoryLimitExceeded) {
      return {
        executionId,
        status: EXECUTION_STATUS.MEMORY_LIMIT_EXCEEDED,
        output: "",
        error: "Memory limit exceeded during execution.",
        line: null,
        exitCode,
        durationMs
      };
    }

    if (rawResult.workerUnavailable || (usedDocker && rawResult.dockerError)) {
      return {
        executionId,
        status: EXECUTION_STATUS.SANDBOX_UNAVAILABLE,
        output: "",
        error: rawResult.workerUnavailable
          ? rawResult.stderr
          : `Docker is not running and '${this.config.id}' is not installed locally. Start Docker Desktop or install '${this.config.id}' to run this language.`,
        line: null,
        exitCode,
        durationMs
      };
    }

    if (exitCode !== 0) {
      const line = extractErrorLine(rawResult.stderr);
      const sanitizedError = sanitizeOutputText(rawResult.stderr, execDir) || "Execution failed";
      const status =
        rawResult.failedStage === "compile" ? EXECUTION_STATUS.COMPILE_ERROR : EXECUTION_STATUS.RUNTIME_ERROR;

      return {
        executionId,
        status,
        output: "",
        error: sanitizedError,
        line,
        exitCode,
        durationMs
      };
    }

    const sanitizedStdout = sanitizeOutputText(rawResult.stdout, execDir);
    return {
      executionId,
      status: EXECUTION_STATUS.SUCCESS,
      output: sanitizedStdout || "No output",
      error: null,
      line: null,
      exitCode: 0,
      durationMs
    };
  }
}

module.exports = { BaseExecutor };
