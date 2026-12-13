const { BaseExecutor } = require("./base.executor");
const { LANGUAGES } = require("../constants/languages");

class GoExecutor extends BaseExecutor {
  constructor() {
    super(LANGUAGES.go);
  }

  prepareCode(code) {
    if (!code.includes("package main")) {
      const importFmt = code.includes("fmt.") ? 'import "fmt"\n' : "";
      return `package main\n${importFmt}func main() {\n${code}\n}`;
    }
    return code;
  }

  getLocalSteps(fileName) {
    return [{ stage: "runtime", command: "go", args: ["run", fileName] }];
  }

  getDockerSpec(fileName) {
    return {
      needsExecTmp: true,
      envVars: { GOCACHE: "/tmp/gocache", GOPATH: "/tmp/gopath" },
      commandArgs: ["go", "run", `/app/${fileName}`]
    };
  }
}

module.exports = { GoExecutor };
