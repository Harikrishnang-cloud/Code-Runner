const env = require("../config/env.config");
const { ERROR_CATEGORIES } = require("../constants/execution.constants");
const { resolveLanguageId } = require("../constants/languages");
const { AppError } = require("../utils/error-handler");

class ValidationService {
  validateExecutionRequest(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new AppError("Request body must be a JSON object.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    const { code, language, input } = body;

    if (typeof code !== "string" || !code.trim()) {
      throw new AppError("Code is required", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    const codeByteLength = Buffer.byteLength(code, "utf8");
    if (codeByteLength > env.maxCodeSizeBytes) {
      throw new AppError(
        `Code exceeds maximum allowed size of ${Math.floor(env.maxCodeSizeBytes / 1024)}KB.`,
        {
          statusCode: 413,
          errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
        }
      );
    }

    let normalizedInput = "";
    if (input !== undefined && input !== null) {
      if (typeof input !== "string") {
        throw new AppError("Input must be a string.", {
          statusCode: 400,
          errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
        });
      }
      const inputByteLength = Buffer.byteLength(input, "utf8");
      if (inputByteLength > env.maxInputSizeBytes) {
        throw new AppError(
          `Input exceeds maximum allowed size of ${Math.floor(env.maxInputSizeBytes / 1024)}KB.`,
          {
            statusCode: 413,
            errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
          }
        );
      }
      normalizedInput = input;
    }

    const rawLanguage = language === undefined || language === null || language === "" ? "javascript" : language;
    if (typeof rawLanguage !== "string") {
      throw new AppError("Language must be a string.", {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.VALIDATION_ERROR
      });
    }

    const resolvedLanguage = resolveLanguageId(rawLanguage);
    if (!resolvedLanguage) {
      throw new AppError(`Unsupported language: ${rawLanguage}`, {
        statusCode: 400,
        errorCategory: ERROR_CATEGORIES.UNSUPPORTED_LANGUAGE
      });
    }

    return {
      code,
      language: resolvedLanguage,
      input: normalizedInput
    };
  }
}

module.exports = new ValidationService();
