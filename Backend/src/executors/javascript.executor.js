const { BaseExecutor } = require("./base.executor");
const { LANGUAGES } = require("../constants/languages");

class JavaScriptExecutor extends BaseExecutor {
  constructor() {
    super(LANGUAGES.javascript);
  }

  getLocalSteps(fileName) {
    return [{ stage: "runtime", command: process.execPath, args: [fileName] }];
  }

  getDockerSpec(fileName) {
    return { commandArgs: ["node", `/app/${fileName}`] };
  }
}

module.exports = { JavaScriptExecutor };
