import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { GalatBoundary } from "./components/ErrorBoundary";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GalatBoundary>
      <App />
    </GalatBoundary>
  </StrictMode>,
);
