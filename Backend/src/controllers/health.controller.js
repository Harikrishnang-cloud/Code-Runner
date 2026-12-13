const executionService = require("../services/execution.service");
const { sendSuccess } = require("../utils/response");

function getHealth(req, res) {
  return sendSuccess(res, {
    status: "ok",
    message: "Code Runner Backend is running",
    uptimeSeconds: Math.floor(process.uptime()),
    execution: executionService.getStatus()
  });
}

module.exports = { getHealth };
