const { BaseExecutor } = require("./base.executor");

class CompiledCStyleExecutor extends BaseExecutor {
  constructor(languageConfig, compiler) {
    super(languageConfig);
    this.compiler = compiler;
  }

  getLocalSteps(fileName, executionId) {
    const outName = process.platform === "win32" ? `app-${executionId}.exe` : `app-${executionId}.out`;
    const runTarget = process.platform === "win32" ? outName : `./${outName}`;
    return [
      { stage: "compile", command: this.compiler, args: [fileName, "-o", outName] },
      { stage: "runtime", command: runTarget, args: [] }
    ];
  }

  getDockerSpec(fileName) {
    return {
      needsExecTmp: true,
      commandArgs: ["sh", "-c", `${this.compiler} "/app/${fileName}" -o /tmp/a.out && /tmp/a.out`]
    };
  }
}

module.exports = { CompiledCStyleExecutor };
