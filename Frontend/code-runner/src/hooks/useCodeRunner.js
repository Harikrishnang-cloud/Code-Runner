import { useCallback, useState } from "react";
import { runCodeApi } from "../services/CodeRunnerApi";

export function useCodeRunner() {
  const [code, setCode] = useState(`console.log("Hello World")`);
  const [output, setOutput] = useState("");
  const [errorLine, setErrorLine] = useState(null);
  const [isRunning, setIsRunning] = useState(false);

  const clearErrorLine = useCallback(() => {
    setErrorLine(null);
  }, []);

  const runCode = useCallback(
    async (language, input = "") => {
      setIsRunning(true);
      setOutput("");
      setErrorLine(null);
      try {
        const data = await runCodeApi(code, language, input);
        if (data.output) {
          setOutput(data.output);
          return true;
        }
        if (data.error) {
          setOutput(data.error);
          setErrorLine(typeof data.line === "number" ? data.line : null);
          return false;
        }
        setOutput("No output");
        return false;
      } catch {
        setOutput("Unable to reach execution server. Please verify the backend is running.");
        return false;
      } finally {
        setIsRunning(false);
      }
    },
    [code]
  );

  return {
    code,
    setCode,
    output,
    errorLine,
    clearErrorLine,
    isRunning,
    runCode
  };
}
