import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "An unexpected UI error occurred." };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#121212",
            color: "#ffffff",
            padding: "24px",
            textAlign: "center"
          }}
        >
          <h2 style={{ marginBottom: "8px" }}>Something went wrong</h2>
          <p style={{ opacity: 0.8, marginBottom: "16px" }}>{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              border: "none",
              background: "#1976D2",
              color: "#ffffff",
              cursor: "pointer"
            }}
          >
            Reload Application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
