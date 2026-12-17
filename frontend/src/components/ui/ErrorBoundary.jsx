import { Component } from "react";

const RELOAD_FLAG = "chunk-reload-attempted";

// Shows a recovery screen instead of a blank page if anything throws while
// rendering. If a page's code file failed to load (common right after a new
// deploy), it reloads once automatically to fetch the new files.
class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error(error);
    const isChunkError = /dynamically imported module|Loading chunk|Importing a module script failed/i.test(
      String(error?.message)
    );
    if (isChunkError && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, "1");
      window.location.reload();
    }
  }

  componentDidMount() {
    sessionStorage.removeItem(RELOAD_FLAG);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 520, margin: "15vh auto", padding: "0 24px" }}>
        <h1 style={{ fontSize: "var(--step-3)", marginBottom: 12 }}>This page didn't load</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          Reload to try again. Your job post and resume are saved, so you won't need to add them again.
        </p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
