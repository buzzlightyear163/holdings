import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { CONFIG } from "./config";
import "./styles/index.css";

const q = new URLSearchParams(location.search).get("theme");
document.documentElement.dataset.theme = q && ["emerald", "ink", "copper"].includes(q) ? q : CONFIG.theme;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
