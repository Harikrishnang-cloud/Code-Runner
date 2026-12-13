const { BaseExecutor } = require("./base.executor");
const { LANGUAGES } = require("../constants/languages");

class PhpExecutor extends BaseExecutor {
  constructor() {
    super(LANGUAGES.php);
  }

  prepareCode(code) {
    if (!code.trim().startsWith("<?php")) {
      return `<?php\n${code}`;
    }
    return code;
  }

  getLocalSteps(fileName) {
    return [{ stage: "runtime", command: "php", args: [fileName] }];
  }

  getDockerSpec(fileName) {
    return { commandArgs: ["php", `/app/${fileName}`] };
  }
}

module.exports = { PhpExecutor };
