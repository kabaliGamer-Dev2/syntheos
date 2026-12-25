/**
 * Visual verification: renders the five source designs next to the five React
 * screens and records honest facts (height, horizontal overflow, console
 * errors) so the port can be compared against the reference.
 *
 * Usage: node scripts/probes/verify-pages.mjs [--fixture]
 *   --fixture seeds a realistic generated workspace into sessionStorage so the
 *   Ideas / Deep Dive / Documents screens can be verified without an LLM call.
 */
import { chromium } from "playwright";
import fs from "node:fs";

const DESIGN_BASE = process.env.DESIGN_BASE ?? "http://127.0.0.1:8090";
const APP_BASE = process.env.APP_BASE ?? "http://localhost:5180";
const OUT = "docs/redesign/v5/shots";
const FIXTURE = process.argv.includes("--fixture");
fs.mkdirSync(OUT, { recursive: true });

const PAGES = [
  { key: "landing", design: "00-landing.html", app: "#/" },
  { key: "configure", design: "01-configure.html", app: "#/configure" },
  { key: "ideas", design: "02-ideas.html", app: "#/ideas" },
  { key: "deep-dive", design: "03-deep-dive.html", app: "#/deep-dive" },
  { key: "documents", design: "04-documents.html", app: "#/documents" },
];

const fixture = {
  configure: {
    tech: ["python", "typescript", "react", "postgresql"],
    customTech: [],
    difficulty: "Intermediate",
    timeline: "2–3 Weeks",
    format: "Individual",
    domain: "Environmental & Civic Tech",
    experience: "Comfortable with basics",
    appType: "Web Application",
    interests: ["Offline-First", "Data Visualization"],
    learning: ["API Design", "Database Modeling"],
    mode: "automatic",
    custom: { problem: "", requirements: "", audience: "", functionality: "", restrictions: "", instructions: "" },
  },
  generated: {
    source: "llm",
    provider: "nvidia",
    requestedCount: 3,
    returnedCount: 3,
    discardedCount: 0,
    profile: {
      interests: ["Environmental & Civic Tech", "Offline-First"],
      skills: ["React", "PostgreSQL"],
      languages: ["Python", "TypeScript"],
      layers: ["Frontend", "Backend", "Database"],
      difficulty: "medium",
      duration_weeks: 3,
      notes: "A web application for the environmental & civic tech domain.",
    },
    engine: { model: "nvidia/nemotron-3-ultra-550b-a55b", temperature: 1, top_p: 0.95, max_tokens: 8192, enable_thinking: true },
    receipt: {
      provider: "nvidia",
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      key_source: "server",
      requested_model: null,
      thinking: true,
      temperature: 1,
      top_p: 0.95,
      max_tokens: 8192,
      elapsed_ms: 42100,
    },
    ideas: [
      {
        id: "idea-fieldnote",
        title: "FieldNote — Offline-First Ecological Survey Kit",
        domain: "Environmental & Civic Tech",
        summary:
          "A resilient field-observation web application that lets biology students record habitat samples offline and sync clean, validated datasets when back on campus.",
        why_fits:
          "Directly exercises Python and TypeScript APIs, React state management and PostgreSQL modelling while matching your Environmental & Civic Tech interest and 3-week horizon.",
        difficulty: "medium",
        duration_weeks: 3,
        features: [
          "Offline observation queue with IndexedDB persistence and conflict-free sync",
          "Configurable species checklist templates per lab assignment",
          "Automatic coordinate capture and ISO-8601 timestamp normalization",
          "One-click CSV and GeoJSON dataset export for lab reports",
        ],
        stack: ["React", "TypeScript", "IndexedDB", "FastAPI", "PostgreSQL"],
        skills_used: ["Offline sync", "REST APIs", "Relational schema design", "CSV export"],
        roadmap: [
          "Offline data model and queue",
          "FastAPI batch sync endpoint",
          "CSV & GeoJSON exporter",
        ],
        fit: {
          matched_interests: ["Environmental & Civic Tech", "Offline-First"],
          matched_skills: ["React", "PostgreSQL"],
          band: "excellent",
        },
      },
      {
        id: "idea-clauselens",
        title: "ClauseLens — Plain-Language License Analyzer",
        domain: "Developer Productivity",
        summary:
          "An educational static-analysis tool that scans a repository's dependencies and explains license obligations in clear, jargon-free language.",
        why_fits: "Uses your TypeScript and Python strengths in a focused, two-week build with a clear information-design challenge.",
        difficulty: "beginner",
        duration_weeks: 2,
        features: [
          "Drag-and-drop parser for package.json and requirements.txt manifests",
          "Side-by-side license obligation breakdown",
          "Conflict detector for mixed copyleft and permissive dependencies",
        ],
        stack: ["TypeScript", "React", "Python", "PostgreSQL"],
        skills_used: ["File parsing", "Dependency trees", "Information hierarchy"],
        roadmap: ["Manifest parsing", "License matrix", "Attribution draft export"],
        fit: {
          matched_interests: ["Developer Productivity"],
          matched_skills: ["TypeScript", "Python"],
          band: "strong",
        },
      },
      {
        id: "idea-pulsegrid",
        title: "PulseGrid — Study-Space & Microgrid Advisor",
        domain: "Health & Campus Life",
        summary:
          "A predictive occupancy and energy-awareness dashboard that helps students find quiet study rooms while modelling building electricity demand.",
        why_fits: "Stretches into time-series forecasting and data-dense UI while keeping the Python and PostgreSQL stack you selected.",
        difficulty: "advanced",
        duration_weeks: 8,
        features: [
          "Hourly occupancy and energy-demand forecasting",
          "Interactive building-wing comparison",
          "Historical trend explorer with CSV ingestion",
          "Automated anomaly alerts for after-hours spikes",
        ],
        stack: ["Python", "scikit-learn", "PostgreSQL", "React"],
        skills_used: ["Time-series modelling", "Data pipelines", "Dashboard design"],
        roadmap: ["Sensor ingest", "Forecasting models", "Advisor UI", "Anomaly alerts"],
        fit: {
          matched_interests: ["Data Visualization"],
          matched_skills: ["Python", "PostgreSQL"],
          band: "moderate",
        },
      },
    ],
  },
  selectedIdeaId: "idea-fieldnote",
  docs: {},
  agentsMd: null,
};

const docEntries = (content) => ({
  status: "done",
  content,
  source: "llm",
  error: null,
  elapsedMs: 5200,
});

fixture.docs = {
  prd: docEntries(
    "# PRD.md — FieldNote\n\n## Overview\nFieldNote is an offline-first ecological survey web application for undergraduate biology labs.\n\n## Goals\n- Eliminate lost observations in zero-signal outdoor study sites.\n- Standardise CSV exports for lab grading.\n\n## Requirements\n| Requirement | Acceptance criteria |\n| --- | --- |\n| Offline capture | Records persist across reloads |\n| Idempotent sync | Repeated retries create no duplicates |\n\n## Out of scope\nMulti-user conflict resolution in v1.\n",
  ),
  brain: docEntries(
    "# BRAIN.md — Working context\n\n## Decisions\n1. IndexedDB is the source of truth in the field.\n2. Client-generated UUIDv4 keys make sync idempotent.\n\n## Risks\n- Browser storage eviction: request persistent storage and show the pending counter.\n",
  ),
  architecture: docEntries(
    "# ARCHITECTURE.md — System design\n\n## Components\n- `local-store/` — IndexedDB schema and queue\n- `sync-engine/` — reconnect and retry worker\n- `api-server/` — FastAPI validation and PostgreSQL\n\n```ts\nPOST /api/v1/observations/batch\n{ \"session_id\": \"lab-bio-204\", \"records\": [] }\n```\n",
  ),
  plan: docEntries(
    "# PLAN.md — Build plan\n\n## Phase 1 (Week 1)\nOffline data model, observation form.\n\n## Phase 2 (Week 2)\nBatch sync endpoint and PostgreSQL migrations.\n\n## Phase 3 (Week 3)\nCSV exporter, pytest suite, offline verification.\n",
  ),
  "plan-day": docEntries(
    "# PLAN-DAY.md — Daily schedule\n\n| Day | Objective | Definition of done |\n| --- | --- | --- |\n| 01 | Repository and schema | Dev servers start, health returns 200 |\n| 02 | IndexedDB store | Records survive offline refresh |\n| 03 | Observation form | Required fields validate |\n",
  ),
};

const agentDoc = `# AGENTS.md — Implementation handoff

Project: **FieldNote — Offline-First Ecological Survey Kit**

- Domain: Environmental & Civic Tech
- Difficulty: medium
- Timeline: 3 weeks

## Repository rules for coding agents

- React 19 + TypeScript + Vite front end; Express API under \`server/\`.
- Keep the generation API contracts intact.
`;

const browser = await chromium.launch();
const results = [];

for (const target of PAGES) {
  const designPage = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await designPage.goto(`${DESIGN_BASE}/${target.design}`, { waitUntil: "networkidle", timeout: 60000 });
  await designPage.waitForTimeout(1200);
  await designPage.screenshot({ path: `${OUT}/design-${target.key}.png`, fullPage: true });
  const designFacts = await designPage.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    h1: document.querySelector("h1")?.textContent?.trim().slice(0, 80) ?? null,
  }));
  await designPage.close();

  const appPage = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  appPage.on("pageerror", (error) => errors.push(String(error)));
  appPage.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await appPage.goto(`${APP_BASE}/`, { waitUntil: "networkidle", timeout: 60000 });
  if (FIXTURE) {
    const seeded = { ...fixture, agentsMd: agentDoc };
    await appPage.evaluate((data) => {
      window.sessionStorage.setItem("ideaforge.atelier.v5", JSON.stringify(data));
    }, seeded);
    await appPage.reload({ waitUntil: "networkidle" });
  }
  await appPage.goto(`${APP_BASE}/${target.app}`, { waitUntil: "networkidle" });
  await appPage.waitForTimeout(1500);
  await appPage.screenshot({ path: `${OUT}/app-${target.key}.png`, fullPage: true });
  const appFacts = await appPage.evaluate(() => ({
    height: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    h1: document.querySelector("h1")?.textContent?.trim().slice(0, 80) ?? null,
    main: Boolean(document.querySelector("main#main-content")),
  }));
  results.push({ page: target.key, design: designFacts, app: appFacts, errors });
  await appPage.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
