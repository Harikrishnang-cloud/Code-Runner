const { BaseExecutor } = require("./base.executor");
const { LANGUAGES } = require("../constants/languages");
const { SandboxManager } = require("../sandbox/sandbox.manager");

class PythonExecutor extends BaseExecutor {
  constructor() {
    super(LANGUAGES.python);
    this.probe = new SandboxManager();
  }

  getLocalSteps(fileName) {
    const pythonCmd = this.probe.isCommandAvailable("python") ? "python" : "python3";
    return [{ stage: "runtime", command: pythonCmd, args: [fileName] }];
  }

  getDockerSpec(fileName) {
    return { commandArgs: ["python3", `/app/${fileName}`] };
  }
}

module.exports = { PythonExecutor };
