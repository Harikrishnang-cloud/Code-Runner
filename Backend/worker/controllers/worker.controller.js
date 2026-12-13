function createWorkerController(workerExecutionService) {
  return {
    getHealth(_req, res) {
      return res.status(200).json(workerExecutionService.getHealth());
    },

    async execute(req, res, next) {
      const abortController = new AbortController();
      const onClose = () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      };
      res.on("close", onClose);

      try {
        const result = await workerExecutionService.executeJob(req.body, {
          requestId: req.requestId,
          abortSignal: abortController.signal
        });

        if (res.writableEnded || res.destroyed) {
          return;
        }
        return res.status(200).json(result);
      } catch (err) {
        if (res.writableEnded || res.destroyed) {
          return;
        }
        return next(err);
      } finally {
        res.off("close", onClose);
      }
    }
  };
}

module.exports = { createWorkerController };
