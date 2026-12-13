const express = require("express");
const healthRoutes = require("./health.routes");
const languageRoutes = require("./language.routes");
const { createExecutionRouter } = require("./execution.routes");
const { getHealth } = require("../controllers/health.controller");
const { createExecutionController } = require("../controllers/execution.controller");
const { validateExecutionRequest } = require("../middlewares/validation.middleware");

const router = express.Router();

// Versioned REST API (v1)
router.use("/api/v1/health", healthRoutes);
router.use("/api/v1/languages", languageRoutes);
router.use("/api/v1/executions", createExecutionRouter({ versioned: true }));

// Backward-compatible legacy routes
router.get("/", getHealth);
router.post("/run", validateExecutionRequest, createExecutionController({ versioned: false }));

module.exports = router;
