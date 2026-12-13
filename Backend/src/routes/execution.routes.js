const express = require("express");
const { createExecutionController } = require("../controllers/execution.controller");
const { validateExecutionRequest } = require("../middlewares/validation.middleware");

function createExecutionRouter({ versioned = false } = {}) {
  const router = express.Router();
  router.post("/", validateExecutionRequest, createExecutionController({ versioned }));
  return router;
}

module.exports = { createExecutionRouter };
