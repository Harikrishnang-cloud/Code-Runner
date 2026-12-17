function RunButton({ onRun, disabled = false, isRunning = false, ...props }) {
  const isDisabled = disabled || isRunning;

  return (
    <button
      type="button"
      onClick={onRun}
      disabled={isDisabled}
      aria-busy={isRunning}
      aria-label={isRunning ? "Running code" : "Run code"}
      className="run-btn"
      {...props}
    >
      {isRunning ? (
        <>
          <span className="run-spinner" aria-hidden="true" />
          <span>Running...</span>
        </>
      ) : (
        <>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
          <span>Run Code</span>
        </>
      )}
    </button>
  );
}

export default RunButton;
