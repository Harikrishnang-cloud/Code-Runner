const express = require("express");

function createWorkerRouter({ controller, hmacAuthMiddleware }) {
  const router = express.Router();

  router.get("/internal/v1/health", controller.getHealth);
  router.post("/internal/v1/execute", hmacAuthMiddleware, controller.execute);

  return router;
}

module.exports = { createWorkerRouter };
