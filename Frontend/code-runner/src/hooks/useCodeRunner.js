import { useCallback, useState } from "react";
import { runCodeApi } from "../services/CodeRunnerApi";

export function useCodeRunner() {
  const [code, setCode] = useState(`console.log("Hello World")`);
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  const runCode = useCallback(
    async (language, input = "") => {
      setIsRunning(true);
      setOutput("");
      try {
        const data = await runCodeApi(code, language, input);
        if (data.output) {
          setOutput(data.output);
          return true;
        }
        if (data.error) {
          setOutput(data.error);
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
    isRunning,
    runCode
  };
}
