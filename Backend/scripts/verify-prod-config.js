const env = require("../src/config/env.config");
const { validateWorkerUrl } = require("../src/sandbox/worker.client");

function verifyProductionConfig() {
  const issues = [];

  if (env.nodeEnv !== "production") {
    issues.push(`NODE_ENV should be 'production' (got '${env.nodeEnv}')`);
  }

  if (env.executionMode !== "worker") {
    issues.push(`EXECUTION_MODE should be 'worker' on Render API (got '${env.executionMode}')`);
  }

  if (!env.corsOrigins || env.corsOrigins.length === 0) {
    issues.push("CORS_ORIGINS must be set to your Vercel/production frontend origin(s)");
  }

  try {
    validateWorkerUrl(env.workerUrl, true);
  } catch (err) {
    issues.push(`WORKER_URL invalid for production: ${err.message}`);
  }

  if (!env.workerSecret || env.workerSecret.length < 32) {
    issues.push("WORKER_SECRET must be set and at least 32 characters long");
  }

  if (issues.length > 0) {
    console.error("Production config preflight FAILED:");
    for (const issue of issues) {
      console.error(` - ${issue}`);
    }
    process.exit(1);
  }

  console.log("Production config preflight PASSED.");
}

if (require.main === module) {
  verifyProductionConfig();
}

module.exports = { verifyProductionConfig };
