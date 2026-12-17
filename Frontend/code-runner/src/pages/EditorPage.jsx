import { lazy, Suspense, useEffect, useState } from "react";
import Modal from "react-modal";
import RunButton from "../components/RunButton/RunButton";
import OutputPanel from "../components/OutputPanel/outputPanel";
import LanguageSelector from "../components/LanguageSelector/languageList";
import TaskTimer from "../components/TaskTimer/TaskTimer";
import Footer from "../components/Footer/Footer";
import { useCodeRunner } from "../hooks/useCodeRunner";
import { toast } from "react-toastify";
import { Tooltip } from 'react-tooltip';
import 'react-tooltip/dist/react-tooltip.css';

const CodeEditor = lazy(() => import("../components/CodeEditor/CodeEditor"));
const QuestionsLibrary = lazy(() => import("../components/QuestionsLibrary/QuestionsLibrary"));
const AboutSection = lazy(() => import("../components/AboutSection/AboutSection"));


function EditorPage() {
  const { code, setCode, output, isRunning, runCode } = useCodeRunner();
  const [language, setLanguage] = useState("javascript");
  const [timeUp, setTimeUp] = useState(false);
  const [taskCompleted, setTaskCompleted] = useState(false);
  const [autoSuggest, setautoSuggest] = useState(true)
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
  const [qtn, setQtn] = useState(false)
  const Default_Languages = {
    javascript: `console.log("Hello World")`,
    typescript: `console.log("Hello TypeScript World")`,
    python: `print("Hello World")`,
    php: `<?php 
    echo "Hello World"
    `,
    c: `#include <stdio.h>
    int main(){
    printf("Hello C World \\n");
    return 0;
    }`,
    cpp: `#include <iostream>
    int main(){
    std::cout << "Hello C++ World" << std::endl;
    return 0;
    }`,
    dart: `print("Hello Dart World");`,
    ruby: `puts "Hello World"`,
    go: `fmt.Println("Hello Go World")`,
  }
  useEffect(() => {
    localStorage.setItem("theme", theme)
  }, [theme])

  useEffect(() => {
    function infoToast() {
      toast.info("This platform is under active development. Some features may add or change without notice. ~ By Development Team", {
        toastId: "dev-info",
      })
    }
    infoToast()
    const interval = setInterval(infoToast, 15 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const ShortCutKey = async (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        if (!timeUp && !isRunning) {
          let success = await runCode(language)
          setTaskCompleted(success)
        }
      }
    }
    document.addEventListener("keydown", ShortCutKey)
    return () => {
      document.removeEventListener("keydown", ShortCutKey)
    }
  }, [timeUp, isRunning, language, runCode])

  return (
    <div style={{ padding: "14px", minHeight: "100vh", background: theme === "dark" ? "#121212" : "#f5f5f5", color: theme === "dark" ? "#ffffff" : "#000000", overflowX: "hidden" }}>

      {/*  navbar  */}
      <header
        className="app-navbar"
        style={{
          background: theme === "dark" ? "#1a1a1a" : "#ffffff",
          border: theme === "dark" ? "1px solid #2e2e2e" : "1px solid #dcdcdc"
        }}
      >
        {/* logo */}
        <div>
          <span style={{ fontWeight: 700, fontSize: "19px", display: "block", letterSpacing: "-0.01em" }}>
            🧑‍💻 Code Runner
          </span>
          <p style={{ margin: "2px 0 0", fontSize: "12px", opacity: 0.85 }}>
            ❤️From a single idea to a running world of code📈 ·{" "}
            <a href="#faq" style={{ color: "inherit", textDecoration: "underline" }}>
              FAQ
            </a>
          </p>
        </div>

        <div className="nav-controls">
          <button
            onClick={() => setQtn(true)}
            className="nav-btn"
            style={{ background: "#1976D2", color: "#fff", border: "1px solid #1565C0" }}
          >
            📚 Library
          </button>

          <Modal isOpen={qtn} onRequestClose={() => setQtn(false)} style={{
            overlay: { backgroundColor: "rgba(0,0,0,0.5)", zIndex: 40 },
            content: {
              inset: "16px", maxWidth: "500px", maxHeight: "calc(100vh - 32px)", margin: "auto", borderRadius: "8px",
              padding: "16px", overflowY: "auto", background: theme === "dark" ? "#1e1e1e" : "#fff", color: theme === "dark" ? "#fff" : "#000"
            }
          }} ariaHideApp={false}><h2>📚 Practice Problems</h2>
            <Suspense fallback={<p>Loading practice problems...</p>}>
              <QuestionsLibrary />
            </Suspense>

            <div style={{ textAlign: "center", marginTop: "15px" }}>
              <button
                onClick={() => setQtn(false)}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  background: "#d33",
                  color: "#fff",
                  border: "none",
                  cursor: "pointer"
                }}
              >
                Close
              </button>
            </div>

          </Modal>

          <button
            onClick={() => setautoSuggest(prev => !prev)}
            className="nav-btn"
            style={{
              border: autoSuggest ? "1px solid #2e7d32" : "1px solid #555",
              background: autoSuggest ? "#2e7d32" : "#444",
              color: "#fff"
            }}
          >
            {autoSuggest ? "Suggestions ON" : "Suggestions OFF"}
          </button>

          <button
            data-tooltip-id="runTip"
            data-tooltip-content="Dark/Light"
            data-tooltip-place="bottom"
            onClick={() => setTheme(prev => (prev === "dark" ? "light" : "dark"))}
            className="nav-btn"
            style={{
              border: theme === "dark" ? "1px solid #555" : "1px solid #ccc",
              background: theme === "dark" ? "#252525" : "#f8f9fa",
              color: theme === "dark" ? "#ffffff" : "#000000"
            }}
          >
            {theme === "dark" ? "☀ Light" : "🌙 Dark"}
          </button>

          <span className="nav-divider" aria-hidden="true" />

          <div className="nav-controls">
            <TaskTimer data-tooltip-id="runTip" data-tooltip-content="Timer" data-tooltip-place="bottom" onTimeUp={setTimeUp} theme={theme} />
            <LanguageSelector data-tooltip-id="runTip" data-tooltip-content="Languages" data-tooltip-place="left" language={language} onChange={(lang) => {
              setLanguage(lang)
              setCode(Default_Languages[lang] || "")
            }} theme={theme} />
          </div>
        </div>
      </header>

      <main id="editor">
        <div className="heading-notice-row">
          <h1 style={{ margin: 0, fontSize: "16px", fontWeight: 600, opacity: 0.9 }}>
            Free Online Compiler to Write and Run Code
          </h1>
          <div
            role="status"
            aria-label="Platform development notice"
            className="notice-marquee-wrap"
            style={{
              background: theme === "dark" ? "rgba(251, 191, 36, 0.12)" : "rgba(217, 119, 6, 0.1)",
              border: theme === "dark" ? "1px solid rgba(251, 191, 36, 0.35)" : "0.5px solid rgba(217, 119, 6, 0.35)",
              color: theme === "dark" ? "#fde68a" : "#92400e"
            }}
          >
            <span className="notice-marquee-track">
              Our platform is currently under active development : some languages are temporarily unavailable for now. Thank you for your patience!
            </span>
          </div>
        </div>
        <Suspense fallback={<div className="editor-container" style={{ display: "grid", placeItems: "center", border: "1px solid #333" }}>Loading editor...</div>}>
          <CodeEditor code={code}
            setCode={(value) => {
              setCode(value);
              setTaskCompleted(false)
            }} language={language} autoSuggest={autoSuggest} theme={theme} />
        </Suspense>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "space-between", alignItems: "center", marginTop: "10px", width: "100%" }}>

        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          {!timeUp && taskCompleted && (
            <span style={{ color: "#4caf50", fontWeight: "bold" }}>
              ✓ Task completed
            </span>
          )}

          {timeUp && (
            <span style={{ color: "#ffcc00", fontWeight: "bold" }}>
              ⚠️ Time’s up! Please stop and review your solution.
            </span>
          )}
        </div>

        <RunButton data-tooltip-id="runTip" data-tooltip-content="Shortcut : Ctrl+Enter" data-tooltip-place="top"
          isRunning={isRunning}
          onRun={async () => {
            const success = await runCode(language);
            if (!timeUp) setTaskCompleted(success);
          }} disabled={timeUp} />
      </div>
      <Tooltip id="runTip" />
      <OutputPanel output={output} theme={theme} />

      <Suspense fallback={null}>
        <AboutSection theme={theme} />
      </Suspense>
      </main>

      <Footer theme={theme} />
    </div>
  );
}

export default EditorPage;
