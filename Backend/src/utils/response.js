function sendSuccess(res, payload, statusCode = 200) {
  return res.status(statusCode).json(payload);
}

function sendError(res, { message, statusCode = 500, errorCategory, requestId, line = null }) {
  const body = {
    error: message
  };

  if (line !== null && line !== undefined) {
    body.line = line;
  }
  if (errorCategory) {
    body.errorCategory = errorCategory;
  }
  if (requestId) {
    body.requestId = requestId;
  }

  return res.status(statusCode).json(body);
}

function sendExecutionResult(res, result, { versioned = false, requestId } = {}) {
  if (result.error) {
    const payload = {
      error: result.error,
      line: result.line ?? null
    };
    if (versioned) {
      payload.executionId = result.executionId;
      payload.status = result.status;
      payload.output = result.output || "";
      payload.exitCode = result.exitCode ?? null;
      payload.durationMs = result.durationMs;
      payload.requestId = requestId;
    }
    return res.status(200).json(payload);
  }

  const payload = {
    output: result.output || "No output"
  };
  if (versioned) {
    payload.executionId = result.executionId;
    payload.status = result.status;
    payload.error = null;
    payload.line = null;
    payload.exitCode = result.exitCode ?? 0;
    payload.durationMs = result.durationMs;
    payload.requestId = requestId;
  }
  return res.status(200).json(payload);
}

module.exports = {
  sendSuccess,
  sendError,
  sendExecutionResult
};
