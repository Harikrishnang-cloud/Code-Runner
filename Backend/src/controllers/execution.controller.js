const executionService = require("../services/execution.service");
const { sendExecutionResult } = require("../utils/response");

function createExecutionController({ versioned = false } = {}) {
  return async function runExecution(req, res, next) {
    const abortController = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };
    res.on("close", onClose);

    try {
      const { code, language, input } = req.validatedExecution;
      const result = await executionService.executeCode({
        code,
        language,
        input,
        requestId: req.requestId,
        abortSignal: abortController.signal
      });
      if (res.writableEnded || res.destroyed) {
        return;
      }
      return sendExecutionResult(res, result, {
        versioned,
        requestId: req.requestId
      });
    } catch (err) {
      if (res.writableEnded || res.destroyed) {
        return;
      }
      return next(err);
    } finally {
      res.off("close", onClose);
    }
  };
}

module.exports = { createExecutionController };
