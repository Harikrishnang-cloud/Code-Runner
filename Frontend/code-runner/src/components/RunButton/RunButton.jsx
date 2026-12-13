function RunButton({ onRun, disabled = false, isRunning = false, ...props }) {
  return (
    <button
      onClick={onRun}
      disabled={disabled || isRunning}
      {...props}
      style={{
        marginTop: 12,
        marginLeft: "auto",
        borderRadius: "8px",
        padding: "9px 18px",
        cursor: disabled || isRunning ? "not-allowed" : "pointer",
        opacity: disabled || isRunning ? 0.6 : 1
      }}
    >
      {isRunning ? "⏳ Running..." : "▶ Run"}
    </button>
  );
}

export default RunButton;
