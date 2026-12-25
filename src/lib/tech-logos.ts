import {
  siDocker,
  siFastapi,
  siFlutter,
  siGithub,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siPytorch,
  siPython,
  siReact,
  siScikitlearn,
  siSqlite,
  siTailwindcss,
  siTypescript,
} from "simple-icons";

export interface TechGlyph {
  title: string;
  hex: string;
  path: string;
}

/**
 * Real brand marks for the technology catalogue. Simple Icons has no AWS or
 * React Native glyph, so those two fall back to a lucide icon + brand colour.
 */
export const TECH_LOGOS: Record<string, TechGlyph | { fallback: string; color: string; title: string }> = {
  python: siPython,
  typescript: siTypescript,
  react: siReact,
  nextjs: siNextdotjs,
  fastapi: siFastapi,
  nodejs: siNodedotjs,
  postgresql: siPostgresql,
  sqlite: siSqlite,
  pytorch: siPytorch,
  scikitlearn: siScikitlearn,
  reactnative: { fallback: "smartphone", color: "#61DAFB", title: "React Native" },
  flutter: siFlutter,
  aws: { fallback: "cloud", color: "#FF9900", title: "AWS" },
  docker: siDocker,
  git: siGithub,
  tailwind: siTailwindcss,
};
