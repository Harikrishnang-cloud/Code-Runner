const { resolveLanguageId } = require("../constants/languages");
const { ERROR_CATEGORIES } = require("../constants/execution.constants");
const { AppError } = require("../utils/error-handler");

const { JavaScriptExecutor } = require("./javascript.executor");
const { TypeScriptExecutor } = require("./typescript.executor");
const { PythonExecutor } = require("./python.executor");
const { CExecutor } = require("./c.executor");
const { CppExecutor } = require("./cpp.executor");
const { PhpExecutor } = require("./php.executor");
const { GoExecutor } = require("./go.executor");
const { DartExecutor } = require("./dart.executor");

const EXECUTOR_REGISTRY = Object.freeze({
  javascript: new JavaScriptExecutor(),
  typescript: new TypeScriptExecutor(),
  python: new PythonExecutor(),
  c: new CExecutor(),
  cpp: new CppExecutor(),
  php: new PhpExecutor(),
  go: new GoExecutor(),
  dart: new DartExecutor()
});

function getExecutor(languageInput) {
  const languageId = resolveLanguageId(languageInput);
  if (!languageId || !EXECUTOR_REGISTRY[languageId]) {
    throw new AppError(`Unsupported language: ${languageInput}`, {
      statusCode: 400,
      errorCategory: ERROR_CATEGORIES.UNSUPPORTED_LANGUAGE
    });
  }
  return EXECUTOR_REGISTRY[languageId];
}

module.exports = {
  EXECUTOR_REGISTRY,
  getExecutor
};
