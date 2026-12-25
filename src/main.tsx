import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Agentation } from "agentation";
import App from "./App";
import { AppProvider } from "@/app/store";
import "./index.css";
import "./styles/design-base.css";
import "./styles/landing.css";
import "./styles/hero-headline.css";
import "./styles/markdown.css";
import "./styles/stack-feed.css";
import "./styles/configure-canvas.css";
import "./styles/arrow-fill-button.css";
import "./styles/select-menu.css";
import "./styles/step-enter.css";

// Agentation is a dev-only visual feedback toolbar: annotate any element and the
// annotation is stored by the local `agentation-mcp` server (default
// http://localhost:4747) so the coding agent can read it as structured context.
// Production builds never render it.
const AGENTATION_ENDPOINT =
  (import.meta.env.VITE_AGENTATION_ENDPOINT as string | undefined) ?? "http://localhost:4747";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
    {import.meta.env.DEV && <Agentation endpoint={AGENTATION_ENDPOINT} />}
  </StrictMode>
);
