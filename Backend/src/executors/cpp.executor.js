const { CompiledCStyleExecutor } = require("./compiled-c-style.executor");
const { LANGUAGES } = require("../constants/languages");

class CppExecutor extends CompiledCStyleExecutor {
  constructor() {
    super(LANGUAGES.cpp, "g++");
  }
}

module.exports = { CppExecutor };
