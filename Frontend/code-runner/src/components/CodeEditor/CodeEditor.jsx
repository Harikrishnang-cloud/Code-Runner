import { useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";

function CodeEditor({ code, setCode, language = "javascript", autoSuggest = true, theme = "dark", errorLine = null }) {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const model = editor.getModel();
    if (!model) return;

    if (typeof errorLine === "number" && errorLine > 0 && errorLine <= model.getLineCount()) {
      monaco.editor.setModelMarkers(model, "code-runner", [
        {
          startLineNumber: errorLine,
          startColumn: 1,
          endLineNumber: errorLine,
          endColumn: model.getLineMaxColumn(errorLine),
          message: "Execution error on this line",
          severity: monaco.MarkerSeverity.Error
        }
      ]);
      editor.revealLineInCenter(errorLine);
    } else {
      monaco.editor.setModelMarkers(model, "code-runner", []);
    }
  }, [errorLine, language]);

  return (
    <div className="editor-container">
      <Editor
        key={language}
        height="100%"
        language={language}
        theme={theme === "dark" ? "vs-dark" : "light"}
        value={code}
        onMount={(editor, monaco) => {
          editorRef.current = editor;
          monacoRef.current = monaco;
        }}
        onChange={(value) => setCode(value || "")}
        options={{
          suggestOnTriggerCharacters: autoSuggest,
          quickSuggestions: autoSuggest ? { other: true, comments: false, strings: true } : false,
          parameterHints: {
            enabled: autoSuggest
          }
        }}
      />
    </div>
  );
}

export default CodeEditor;
