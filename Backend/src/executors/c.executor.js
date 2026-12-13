const { CompiledCStyleExecutor } = require("./compiled-c-style.executor");
const { LANGUAGES } = require("../constants/languages");

class CExecutor extends CompiledCStyleExecutor {
  constructor() {
    super(LANGUAGES.c, "gcc");
  }
}

module.exports = { CExecutor };
