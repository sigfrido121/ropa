import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./app/App";
import "./index.css";

// Phase 0 ships no data layer yet; the service worker is what makes the shell
// open with no network and no Safari chrome.
registerSW({ immediate: true });

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
