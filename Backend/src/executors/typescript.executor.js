const path = require("path");
const { BaseExecutor } = require("./base.executor");
const { LANGUAGES } = require("../constants/languages");

class TypeScriptExecutor extends BaseExecutor {
  constructor() {
    super(LANGUAGES.typescript);
  }

  getLocalSteps(fileName) {
    const tsNodeBin = path.resolve(__dirname, "../../node_modules/ts-node/dist/bin.js");
    return [
      {
        stage: "runtime",
        command: process.execPath,
        args: [tsNodeBin, "--transpile-only", fileName]
      }
    ];
  }

  getDockerSpec(fileName) {
    return {
      commandArgs: ["ts-node", "--transpile-only", "-O", '{"module":"CommonJS"}', `/app/${fileName}`]
    };
  }
}

module.exports = { TypeScriptExecutor };
