const validationService = require("../services/validation.service");

function validateExecutionRequest(req, _res, next) {
  try {
    req.validatedExecution = validationService.validateExecutionRequest(req.body);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { validateExecutionRequest };
