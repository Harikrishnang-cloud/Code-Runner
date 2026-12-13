const env = require("../config/env.config");
const { RESOURCE_LIMITS } = require("./resource.limits");

function buildContainerArgs({
  containerName,
  image,
  execDir,
  commandArgs,
  needsExecTmp = false,
  envVars = {}
}) {
  const tmpfsOptions = needsExecTmp
    ? `rw,exec,nosuid,nodev,size=${RESOURCE_LIMITS.tmpfsSize}`
    : `rw,noexec,nosuid,nodev,size=${RESOURCE_LIMITS.tmpfsSize}`;

  const args = [
    "run",
    "--rm",
    "-i",
    "--name",
    containerName,
    "--network=none",
    "--read-only",
    "--cap-drop=ALL",
    "--security-opt=no-new-privileges:true",
    `--pids-limit=${RESOURCE_LIMITS.pidsLimit}`,
    `--cpus=${RESOURCE_LIMITS.cpus}`,
    `--memory=${RESOURCE_LIMITS.memory}`,
    `--memory-swap=${RESOURCE_LIMITS.memorySwap}`,
    `--ulimit=nofile=${RESOURCE_LIMITS.nofileLimit}:${RESOURCE_LIMITS.nofileLimit}`,
    `--ulimit=fsize=${RESOURCE_LIMITS.maxFileSizeBytes}:${RESOURCE_LIMITS.maxFileSizeBytes}`,
    "--user=65534:65534",
    "--tmpfs",
    `/tmp:${tmpfsOptions}`,
    "-v",
    `${execDir}:/app:ro`,
    "-w",
    "/app"
  ];

  if (env.dockerRuntime) {
    args.push(`--runtime=${env.dockerRuntime}`);
  }
  if (env.dockerSeccompProfile) {
    args.push(`--security-opt=seccomp=${env.dockerSeccompProfile}`);
  }
  if (env.dockerApparmorProfile) {
    args.push(`--security-opt=apparmor=${env.dockerApparmorProfile}`);
  }

  for (const [key, value] of Object.entries(envVars)) {
    args.push("-e", `${key}=${value}`);
  }

  args.push(image, ...commandArgs);
  return args;
}

module.exports = { buildContainerArgs };
