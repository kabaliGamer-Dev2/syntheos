/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Local agentation-mcp server the dev-only Agentation toolbar talks to. */
  readonly VITE_AGENTATION_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
