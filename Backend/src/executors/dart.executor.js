const { BaseExecutor } = require("./base.executor");
const { LANGUAGES } = require("../constants/languages");

class DartExecutor extends BaseExecutor {
  constructor() {
    super(LANGUAGES.dart);
  }

  prepareCode(code) {
    if (!code.includes("main(")) {
      return `void main() {\n${code}\n}`;
    }
    return code;
  }

  getLocalSteps(fileName) {
    return [{ stage: "runtime", command: "dart", args: [fileName] }];
  }

  getDockerSpec(fileName) {
    return {
      envVars: { HOME: "/tmp" },
      commandArgs: ["dart", `/app/${fileName}`]
    };
  }
}

module.exports = { DartExecutor };
