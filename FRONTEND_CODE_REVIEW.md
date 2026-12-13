# Frontend Code Review — Code Runner

**Stack**: React 19.2.0, Vite 7.3.0, `@monaco-editor/react` 4.7.0, `react-modal` 3.16.3, `react-toastify` 11.0.5, `react-tooltip` 5.30.0.  
**Static Verification**: `npm run lint` passed (0 errors, 0 warnings); `npm run build` succeeded (`dist/` built in `1.06s`, 94 modules).

---

## 1. File-by-File Analysis
- **`src/main.jsx`** (L1–10): Mounts `<App />` inside `<StrictMode>`. Clean.
- **`src/App.jsx`** (L1–15): Renders `<EditorPage />` and `<ToastContainer position="bottom-right" autoClose={8000} />`. Clean.
- **`src/pages/EditorPage.jsx`** (L1–190):
  - Manages `language`, `timeUp`, `taskCompleted`, `autoSuggest`, `theme` (lazy `localStorage.getItem("theme") || "dark"`), and `qtn` (modal).
  - Registers `Ctrl+Enter` / `Cmd+Enter` `keydown` listener with cleanup (`removeEventListener`) and guards against `!timeUp && !isRunning`.
  - **Issues**:
    - **[FE-01 | MEDIUM]** No `<textarea>` or UI control for custom `stdin` input, even though `runCodeApi(code, language, input)` and `useCodeRunner` support `input`.
    - **[FE-02 | MEDIUM]** No React `ErrorBoundary` wrapping `<EditorPage />` or `<CodeEditor />`; a Monaco load failure would unmount the entire app.
    - **[FE-03 | LOW]** Inline `style={{...}}` objects are recreated on every render; `overflow: "hidden"` on root div (L76) can clip content on small screens.
    - **[FE-04 | LOW]** `EditorPage.jsx` L50–58 shows a dev toast every 15 minutes (`"This platform is under active development..."`), which is noisy for production users.
- **`src/hooks/useCodeRunner.js`** (L1–40):
  - Manages `code`, `output`, `isRunning`, and `useCallback`-memoized `runCode(language, input = "")`.
  - Wraps `runCodeApi` in `try/catch/finally`, preventing unhandled rejections on network failure.
  - **Issue**: **[FE-05 | LOW]** `data.line` returned by Backend is not passed to Monaco Editor to highlight error lines.
- **`src/services/CodeRunnerApi.js`** (L1–31):
  - Uses `import.meta.env.VITE_BACKENDURL || "http://localhost:1729/run"`.
  - Sends `{ code, language, input }`, applies `30000ms` `AbortController` timeout, checks `res.ok`, and handles `AbortError`.
- **`src/components/CodeEditor/CodeEditor.jsx`** (L1–23):
  - Uses `key={language}` (L7), which cleanly re-initializes Monaco on language switch, though switching back and forth discards unsaved edits per language (`Default_Languages[lang]` overwrites `code` in `EditorPage.jsx` L142).
- **`src/components/LanguageSelector/languageList.jsx`** (L1–42):
  - Enables `javascript`, `typescript`, `python`, `dart`, `php`, `go`, `c`, `ruby`, `cpp`; disables `r`, `C#`, `Java`.
  - **Issue**: **[FE-06 | MEDIUM]** `<option value="ruby">Ruby (Work in progress...)</option>` (L31) is enabled in the dropdown, but Backend explicitly rejects `ruby` with `400 Unsupported language: ruby`.
- **`src/components/RunButton/RunButton.jsx`** (L1–21): Forwards `disabled`, `isRunning`, and `...props`. Clean.
- **`src/components/OutputPanel/outputPanel.jsx`** (L1–27): Displays `output || "No output"` inside `<pre>`. Clean.
- **`src/components/TaskTimer/TaskTimer.jsx`** (L1–107): Clears `intervalRef.current` on unmount via `useEffect`. Clean.
- **`src/components/QuestionsLibrary/QuestionsLibrary.jsx`** (L1–88): Persists completed problems in `localStorage`. Clean.

## 2. Dependency Audit (`Frontend/code-runner/package.json`)
- `npm audit --omit=dev` reports **2 vulnerabilities** (`1 moderate`, `1 high`) in transitive `dompurify` (`<=3.4.18`) via `monaco-editor`.
