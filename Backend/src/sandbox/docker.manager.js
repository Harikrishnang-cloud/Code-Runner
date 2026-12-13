const { execFile, spawn } = require("child_process");
const { buildContainerArgs } = require("./container.config");
const { RESOURCE_LIMITS } = require("./resource.limits");

const activeContainers = new Map();

function isDockerAvailable() {
  return new Promise((resolve) => {
    execFile("docker", ["info"], { timeout: 3000, windowsHide: true }, (error) => {
      resolve(!error);
    });
  });
}

function forceRemoveContainer(containerName) {
  return new Promise((resolve) => {
    execFile("docker", ["rm", "-f", containerName], { timeout: 3000, windowsHide: true }, () => {
      resolve();
    });
  });
}

async function cleanupAllContainers() {
  const names = Array.from(activeContainers.values()).map((entry) => entry.containerName);
  for (const entry of activeContainers.values()) {
    try {
      entry.child.kill("SIGKILL");
    } catch {
      // Ignore already exited child
    }
  }
  activeContainers.clear();
  await Promise.all(names.map((name) => forceRemoveContainer(name)));
}

function writeStdinSafely(child, input) {
  if (!child.stdin) return;
  child.stdin.on("error", () => {
    // Ignore EPIPE when child exits before reading all stdin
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

function runInDocker({
  executionId,
  image,
  commandArgs,
  execDir,
  input = "",
  timeoutMs = RESOURCE_LIMITS.dockerTimeoutMs,
  maxOutputBytes = RESOURCE_LIMITS.maxOutputBytes,
  needsExecTmp = false,
  envVars = {},
  abortSignal = null
}) {
  const containerName = `coderunner-${executionId}`;
  const args = buildContainerArgs({
    containerName,
    image,
    execDir,
    commandArgs,
    needsExecTmp,
    envVars
  });

  return new Promise((resolve) => {
    if (abortSignal?.aborted) {
      return resolve({
        exitCode: null,
        stdout: "",
        stderr: "Execution cancelled",
        timedOut: false,
        cancelled: true,
        outputLimitExceeded: false,
        memoryLimitExceeded: false,
        dockerError: false
      });
    }

    const child = spawn("docker", args, {
      shell: false,
      windowsHide: true
    });

    activeContainers.set(executionId, { containerName, child });
    writeStdinSafely(child, input);

    let stdout = "";
    let stderr = "";
    let outputBytes = 0;
    let outputLimitExceeded = false;
    let timedOut = false;
    let cancelled = false;
    let settled = false;
    let forceResolveTimer = null;

    const finish = async (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(forceResolveTimer);
      if (abortSignal) {
        abortSignal.removeEventListener("abort", onAbort);
      }
      activeContainers.delete(executionId);

      if (timedOut || outputLimitExceeded || cancelled || result.dockerError) {
        await forceRemoveContainer(containerName);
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
      forceResolveTimer = setTimeout(() => {
        finish({
          exitCode: null,
          stdout,
          stderr,
          timedOut,
          cancelled,
          outputLimitExceeded,
          memoryLimitExceeded: false,
          dockerError: false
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
        outputLimitExceeded: false,
        memoryLimitExceeded: false,
        dockerError: true
      });
    });

    child.on("close", (code) => {
      const dockerUnavailable =
        code !== 0 &&
        /dockerDesktopLinuxEngine|docker_engine|cannot connect to the docker daemon|is the docker daemon running/i.test(
          stderr
        );
      const memoryLimitExceeded = code === 137 && !timedOut && !outputLimitExceeded && !cancelled;

      finish({
        exitCode: timedOut || cancelled || outputLimitExceeded ? null : code,
        stdout,
        stderr,
        timedOut,
        cancelled,
        outputLimitExceeded,
        memoryLimitExceeded,
        dockerError: dockerUnavailable
      });
    });
  });
}

module.exports = {
  activeContainers,
  isDockerAvailable,
  forceRemoveContainer,
  cleanupAllContainers,
  runInDocker
};
