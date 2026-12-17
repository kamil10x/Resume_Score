import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import AuthProvider from "./utils/AuthContext.jsx";
import DraftProvider from "./utils/DraftContext.jsx";
import ErrorBoundary from "./components/ui/ErrorBoundary.jsx";
import { warmUpServer } from "./utils/axios";

warmUpServer();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <DraftProvider>
            <App />
          </DraftProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
