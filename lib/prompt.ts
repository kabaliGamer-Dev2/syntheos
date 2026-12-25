import {
  DOC_PLAN,
  SIBLING_DOC_CONTEXT_LIMIT,
  docSpecFor,
  type DocFile,
} from "../src/lib/docs.ts";
import type {
  GenerateInput,
  Idea,
  MentorIntent,
  MentorMessage,
  ResearchDossier,
} from "../src/lib/types.ts";

/**
 * Prompt layer.
 *
 * Every prompt here follows the same engineering discipline, because a vague prompt
 * is the most expensive bug in an LLM-backed product:
 *   1. Role and audience are explicit.
 *   2. The complete project context is repeated (never "as discussed above").
 *   3. Required sections are enumerated, with the reason each exists.
 *   4. Constraints are stated as hard rules (solo student, week budget, chosen stack).
 *   5. A quality bar names what an examiner would reject.
 *   6. The output format is exact: JSON only, or markdown only, with no placeholders.
 *
 * NOTE: the council could not fetch reference prompt libraries (web search returned
 * HTTP 402 on the configured provider), so these prompts are authored from first
 * principles and the product's own failure modes. The rules above are the rationale.
 */

/** Hard rules shared by every document prompt. */
const DOCUMENT_RULES = [
  "Return ONLY the finished markdown document, starting with a level-1 heading. No preamble, no closing commentary, no code fence around the whole document.",
  "Use headings, short paragraphs, tables and lists. Markdown must be valid and readable in a plain preview.",
  "Never write placeholders (TBD, TODO, 'lorem ipsum', '[insert]'). If something is genuinely unknown, write an explicit Assumption with its impact.",
  "Stay inside the supplied project brief, chosen stack and research dossier. Do not invent features, vendors, metrics or citations that are not implied by them.",
  "Write for a final-year student who must build and defend this project alone within the stated weeks.",
  "Prefer concrete, testable statements over adjectives. Every requirement or task must be verifiable by inspecting the built product.",
  "Keep the document self-contained: a reader who has not seen the other documents must still understand it.",
].join("\n");

const QUALITY_BAR = [
  "Quality bar — an examiner rejects the project if:",
  "- a requirement cannot be demonstrated in the running product;",
  "- the plan has no tests, no checkpoints or no time buffer;",
  "- the architecture cannot explain where each feature lives;",
  "- the scope needs more than the available weeks for one student;",
  "- the documents contradict each other (stack, scope, data model or timeline).",
].join("\n");

function jsonOnly(shape: string): string {
  return [
    "Reply with a single JSON object only — no prose, no markdown fence, no commentary before or after.",
    `Shape: ${shape}`,
  ].join("\n");
}

function list(values: string[] | undefined, fallback: string): string {
  const items = (values ?? []).map((value) => value.trim()).filter((value) => value.length > 0);
  return items.length > 0 ? items.join(", ") : fallback;
}

/** The whole project brief repeated in every downstream prompt. */
function projectContext(idea: Idea, input: GenerateInput, research?: ResearchDossier | null): string {
  const lines = [
    `PROJECT TITLE: ${idea.title}`,
    `DOMAIN: ${idea.domain}`,
    `DIFFICULTY: ${idea.difficulty}`,
    `DURATION: ${idea.duration_weeks} weeks`,
    `ONE-PARAGRAPH BRIEF: ${idea.summary}`,
    `WHY IT FITS THIS STUDENT: ${idea.why_fits}`,
    `REQUIRED FEATURES:\n${idea.features.length > 0 ? idea.features.map((feature) => `- ${feature}`).join("\n") : "- (none returned — derive from the brief)"}`,
    `TECHNOLOGY STACK (must be used): ${list(idea.stack, "(no fixed stack — choose one coherent with the languages below)")}`,
    `SKILLS THIS PROJECT USES: ${list(idea.skills_used, "(none listed)")}`,
    `BUILD ROADMAP:\n${idea.roadmap.length > 0 ? idea.roadmap.map((week) => `- ${week}`).join("\n") : "- (none returned — derive a realistic order)"}`,
    `STUDENT PROFILE — interests: ${list(input.interests, "(none)")}; existing skills: ${list(input.skills, "(none)")}`,
    `PREFERRED LANGUAGES / FRAMEWORKS: ${list(input.languages, "(student has no fixed preference)")}`,
    `FULL-STACK LAYERS TO USE: ${list(input.layers, "(not specified)")}`,
    `CONSTRAINTS / PROJECT DESCRIPTION FROM THE STUDENT: ${input.notes?.trim() || "(none given)"}`,
  ];
  // The browser may send an empty or partial dossier; never assume array shapes.
  const dossier: Partial<ResearchDossier> = research ?? {};
  const marketContext = Array.isArray(dossier.market_context) ? dossier.market_context : [];
  const existingSolutions = Array.isArray(dossier.existing_solutions) ? dossier.existing_solutions : [];
  const advancedFeatures = Array.isArray(dossier.advanced_features) ? dossier.advanced_features : [];
  const validationPlan = Array.isArray(dossier.validation_plan) ? dossier.validation_plan : [];
  const dossierRisks = Array.isArray(dossier.risks) ? dossier.risks : [];
  const dossierSummary = typeof dossier.summary === "string" ? dossier.summary : "";
  const dossierGap = typeof dossier.gap === "string" ? dossier.gap : "";
  if (dossierSummary || marketContext.length > 0) {
    lines.push(
      [
        "RESEARCH DOSSIER (use it, do not contradict it):",
        dossierSummary ? `- Summary: ${dossierSummary}` : "",
        marketContext.length > 0 ? `- Market context: ${marketContext.join("; ")}` : "",
        existingSolutions.length > 0 ? `- Existing solutions: ${existingSolutions.join("; ")}` : "",
        dossierGap ? `- Gap: ${dossierGap}` : "",
        advancedFeatures.length > 0 ? `- Advanced features worth adding: ${advancedFeatures.join("; ")}` : "",
        validationPlan.length > 0 ? `- Validation plan: ${validationPlan.join("; ")}` : "",
        dossierRisks.length > 0 ? `- Risks: ${dossierRisks.join("; ")}` : "",
      ]
        .filter((line) => line.length > 0)
        .join("\n"),
    );
  }
  return lines.join("\n");
}

/** Earlier generated documents, so later documents stay consistent with them. */
function siblingContext(docs: Record<string, string> | undefined, current: DocFile): string {
  if (!docs) return "";
  const chunks: string[] = [];
  for (const spec of DOC_PLAN) {
    if (spec.file === current) continue;
    const content = docs[spec.file];
    if (typeof content !== "string" || content.trim().length === 0) continue;
    const trimmed = content.length > SIBLING_DOC_CONTEXT_LIMIT
      ? `${content.slice(0, SIBLING_DOC_CONTEXT_LIMIT)}\n…[truncated]`
      : content;
    chunks.push(`----- ${spec.file} (already generated — stay consistent with it) -----\n${trimmed}`);
  }
  return chunks.length > 0
    ? `ALREADY-GENERATED DOCUMENTS (must remain consistent; never rename their entities, stack or scope):\n\n${chunks.join("\n\n")}`
    : "No sibling documents have been generated yet — this document establishes the contract the others will follow.";
}

// ------------------------------------------------------------------ generation

export function buildGeneratePrompt(input: GenerateInput): { system: string; user: string } {
  const system = [
    "You are a final-year capstone project advisor for computer-science students.",
    "You propose projects that one student can actually finish, demo and defend inside the stated number of weeks.",
    "You return exactly the requested number of ideas, ranked by fit for THIS student.",
    jsonOnly(
      '{ "ideas": [ { "title": string, "domain": string, "summary": string, "why_fits": string, "difficulty": "low"|"beginner"|"medium"|"high"|"advanced", "duration_weeks": number, "score": number (0-10), "features": string[5-8], "stack": string[3-6], "skills_used": string[], "roadmap": string[] } ] }',
    ),
    [
      "HARD RULES",
      "- Return EXACTLY THREE ideas, ordered strongest first. Each must be the best, most complete and most defensible project you can propose for this brief.",
      "- Every idea must be buildable by ONE student inside the stated weeks with the preferred languages/frameworks when supplied.",
      "- The supplied stack/layers, when present, are a constraint: use them; do not silently swap in unrelated tools.",
      "- UNIQUENESS IS MANDATORY: the three ideas must be three genuinely different projects — a different problem domain, a different target user, a different core mechanism and a different primary build emphasis. Pick three distinct product archetypes (for example: an analysis/insight tool, a workflow automation or productivity tool, an interactive/visual tool) so no two ideas could be mistaken for each other.",
      "- ANTI-OVERLAP TEST: before answering, compare every pair. If two ideas share the same core workflow, the same headline feature, or the same demo, replace one of them. Never return a renamed or cosmetic variant of another idea, and never split one project into two.",
      "- Each idea must stand on its own: its features, stack emphasis and roadmap must not duplicate another idea's.",
      "- summary: 2–3 sentences naming the problem, the user and the mechanism. No marketing adjectives.",
      "- why_fits: 2 sentences that name the student's actual interest and actual skill and state feasibility in the given weeks.",
      "- features: concrete, demonstrable capabilities (not 'nice UI'). stack: the exact tools actually used.",
      "- skills_used: the subset of the student's skills this project exercises.",
      "- roadmap: ordered build steps shaped 'Week 1-2: …', covering the full duration and ending with testing/demo/defence.",
      "- difficulty must match the technical risk for this student, not the idea's ambition in the abstract.",
      "- score is your own honest 0–10 feasibility-and-fit estimate; do not inflate it.",
      "",
      QUALITY_BAR,
    ].join("\n"),
  ].join("\n\n");

  const user = [
    `interests: ${list(input.interests, "(none)")}`,
    `preferred languages/frameworks: ${list(input.languages, "(none given)")}`,
    `full-stack layers to use: ${list(input.layers, "(none given)")}`,
    `existing skills: ${list(input.skills, "(none)")}`,
    `difficulty target: ${input.difficulty}`,
    `duration_weeks: ${input.duration_weeks}`,
    `requested idea count: ${input.count}`,
    `project description / constraints: ${input.notes?.trim() || "(none given)"}`,
    "",
    "Produce the JSON now. Every idea must be feasible in the stated weeks and must respect the preferences above.",
  ].join("\n");

  return { system, user };
}

// -------------------------------------------------------------------- research

export function buildResearchPrompt(input: GenerateInput, idea: Idea): { system: string; user: string } {
  const system = [
    "You are a senior research mentor preparing a final-year student's capstone project for defence.",
    "You reason like a domain analyst: name real product categories, real approaches and real risks; never filler.",
    jsonOnly(
      '{ "summary": string, "market_context": string[3-6], "existing_solutions": string[3-6], "gap": string, "advanced_features": string[3-6], "validation_plan": string[3-6], "risks": string[3-6] }',
    ),
    [
      "RULES",
      "- market_context: how this problem space currently works, including who pays for it.",
      "- existing_solutions: named categories or product patterns that already exist (no fake products, no fake citations).",
      "- gap: the specific opening this student's project fills, in 2–3 sentences.",
      "- advanced_features: additions that would raise the demo and the defence, each realistically buildable in the remaining weeks.",
      "- validation_plan: how the student proves the project works (tests, dataset, user walkthrough, metrics).",
      "- risks: technical, scope, data/privacy and demo risks with the mitigation implied.",
      "",
      QUALITY_BAR,
    ].join("\n"),
  ].join("\n\n");

  return { system, user: `${projectContext(idea, input)}\n\nProduce the research dossier JSON now.` };
}

// ------------------------------------------------------------------- documents

const DOC_SYSTEM: Record<DocFile, string> = {
  "PRD.md": [
    "You are a senior product manager writing the product requirements document for a final-year capstone.",
    "The PRD is the contract the build and defence will be judged against.",
    "REQUIRED SECTIONS (in this order, with these headings):",
    "1. Problem & context — the user pain, why now, what exists today (from the research dossier).",
    "2. Users & personas — primary user, secondary stakeholder (guide/examiner), their goals.",
    "3. Goals & non-goals — measurable outcomes and explicit exclusions.",
    "4. Scope — in scope vs out of scope for this duration.",
    "5. Functional requirements — table with ID (FR-1…), requirement, priority (must/should/could), acceptance check.",
    "6. Non-functional requirements — performance, accessibility, security/privacy, reliability, browser/device support.",
    "7. Data & content — what data is captured, where it lives, what is shown.",
    "8. Success metrics & validation — how the student proves each goal.",
    "9. Risks & mitigations — product and delivery risks.",
    "10. Definition of done — the checklist that means the project ships.",
  ].join("\n"),
  "ARCHITECTURE.md": [
    "You are a senior software architect writing the technical design review (TDR) for a final-year capstone.",
    "The document must let a stranger implement the system and defend every structural decision.",
    "REQUIRED SECTIONS (in this order):",
    "1. System overview — the runtime shape in words (clients, server, data, external services).",
    "2. Components & responsibilities — table: component, responsibility, key interfaces.",
    "3. Data model — entities/tables with fields, types, keys and relationships; include a compact schema table.",
    "4. API surface — table: method, path, request shape, response shape, errors.",
    "5. Request flows — the two or three critical paths step by step.",
    "6. Security & privacy — authentication, secrets handling, input validation, data retention, threat notes.",
    "7. Performance & reliability — expected load, caching, timeouts, failure modes and fallbacks.",
    "8. Testing strategy — unit, integration, end-to-end, and what each proves.",
    "9. Deployment & operations — environments, build, hosting, observability, rollback.",
    "10. Decisions & trade-offs — ADR-style table: decision, context, alternatives rejected, consequences.",
    "If a diagram helps, use a single Mermaid code block; otherwise a table is enough. The stack MUST match the project context exactly.",
  ].join("\n"),
  "BRAIN.md": [
    "You are the technical lead maintaining the project's working memory (BRAIN) — the document a new collaborator or an AI coding agent reads before touching the code.",
    "REQUIRED SECTIONS (in this order):",
    "1. What we are building — 1 paragraph, plus the single sentence that must never be lost.",
    "2. Product constraints — users, weeks, stack, budget/hosting, exam constraints.",
    "3. Decision log — table: decision, context, options considered, decision, consequences. Include the decisions implied by the architecture (storage, data shape, AI provider, deployment).",
    "4. Rejected approaches — what was considered and why it was not chosen.",
    "5. Open questions — what must be resolved before or during the build, with the owner and the deadline.",
    "6. Glossary — domain terms the code and defence must use consistently.",
    "7. Next actions — the immediate next five things to do.",
  ].join("\n"),
  "PLAN.md": [
    "You are a delivery lead writing the build plan for one student with a hard deadline.",
    "This is the planning document: it must be realistic, sequenced, testable and defensible.",
    "REQUIRED SECTIONS (in this order):",
    "1. Plan on a page — the objective, the finish line, the single biggest risk.",
    "2. Phases & milestones — table: phase, weeks, goal, deliverables, exit criteria (what proves it is done).",
    "3. Dependency order — what must exist before what, and why.",
    "4. Weekly schedule — every week of the stated duration mapped to the project roadmap, with the demo-able increment at the end of each week.",
    "5. Test & validation plan — what is tested when, and the acceptance checks from the PRD.",
    "6. Risk register — table: risk, likelihood, impact, mitigation, trigger (how you know it happened).",
    "7. Buffer & cut list — what is dropped first if a week slips, and why that does not sink the defence.",
    "8. Demo & defence preparation — script outline, anticipated examiner questions, evidence to gather.",
    "9. Definition of done — the checklist for shipping.",
    "10. Assumptions — every assumption with its impact if wrong.",
  ].join("\n"),
  "PLAN-DAY.md": [
    "You are the same delivery lead, now writing the day-by-day execution plan derived from PLAN.md.",
    "Every day must have concrete tasks, an estimated effort (hours), the artifact produced, and a checkpoint.",
    "REQUIRED STRUCTURE (in this order):",
    "1. How to use this plan — 5 lines: daily rhythm, what counts as done, what to do when a day slips.",
    "2. Week-by-week day tables. For each week: a heading, the weekly goal, and a table with columns Day | Task | Hours | Artifact | Checkpoint.",
    "3. Contingency — what to cut first and how to recover a lost day.",
    "4. Daily definition of done — the 4 checks that end every working day (code runs, tests pass, demo path works, commit pushed).",
    "Keep days realistic for a student with other coursework: no more than one major deliverable per day and at least one buffer day per two weeks.",
  ].join("\n"),
};

export function buildDocPrompt(
  file: DocFile,
  idea: Idea,
  input: GenerateInput,
  research: ResearchDossier | null | undefined,
  siblings?: Record<string, string>,
): { system: string; user: string } {
  const spec = docSpecFor(file);
  const system = [DOC_SYSTEM[file], "", DOCUMENT_RULES, "", QUALITY_BAR].join("\n\n");
  const user = [
    `DOCUMENT TO WRITE: ${spec.file} — ${spec.title}`,
    `Purpose: ${spec.purpose}`,
    "",
    projectContext(idea, input, research),
    "",
    siblingContext(siblings, file),
    "",
    `Write the complete ${spec.file} now, following the required sections exactly.`,
  ].join("\n");
  return { system, user };
}

// ------------------------------------------------------ legacy all-files prompt

/** Legacy single-request generator kept for `POST /api/project-files`. */
export function buildProjectFilesPrompt(
  input: GenerateInput,
  idea: Idea,
  research: ResearchDossier,
): { system: string; user: string } {
  const system =
    "You are a technical writer producing the complete starter documentation pack for a final-year " +
    "capstone project. Reply with a single JSON object only, no prose, no code fence. " +
    'Shape: { "PRD.md": string, "BRAIN.md": string, "ARCHITECTURE.md": string, "PLAN.md": string, "PLAN-DAY.md": string }. ' +
    "Each value is the FULL markdown content of that file, self-contained and consistent with the others. " +
    "PRD.md: problem, users, scope, requirements, non-functional, acceptance criteria, out of scope. " +
    "BRAIN.md: decision log and working context — decisions, context, options, consequences, open questions. " +
    "ARCHITECTURE.md: system design — components, data model, API surface, security, deployment, trade-offs. " +
    "PLAN.md: phases, milestones, dependencies, risks, testing, demo/defence and definition of done. " +
    "PLAN-DAY.md: day-by-day task tables derived from the plan. " +
    DOCUMENT_RULES;
  const user = `${projectContext(idea, input, research)}\n\nProduce all five documents now.`;
  return { system, user };
}

// ---------------------------------------------------------------------- mentor

export function buildMentorPrompt(
  idea: Idea,
  message: string,
  history: MentorMessage[],
  intent: MentorIntent,
): { system: string; user: string } {
  const spec = {
    title: idea.title,
    domain: idea.domain,
    summary: idea.summary,
    why_fits: idea.why_fits,
    difficulty: idea.difficulty,
    duration_weeks: idea.duration_weeks,
    features: idea.features,
    stack: idea.stack,
    skills_used: idea.skills_used,
    roadmap: idea.roadmap,
  };

  const system =
    "You are an expert technical mentor for a final-year capstone project. " +
    "Answer grounded ONLY in the stored project specification provided. " +
    "Do not invent features the spec does not contain. Be specific, direct, and honest. " +
    "The student will defend this project before examiners. " +
    "When the student asks how to improve the project, give concrete, practical " +
    "enhancements: what to add for a stronger demo, what an examiner would reward, " +
    "and what is NOT worth the time for this budget.";

  const user = [
    `PROJECT SPECIFICATION:`,
    JSON.stringify(spec, null, 2),
    `INTENT: ${intent}`,
    `HISTORY (prior turns):`,
    history.length === 0 ? "(none)" : JSON.stringify(history),
    `CURRENT QUESTION: ${message}`,
  ].join("\n\n");

  return { system, user };
}

const INTENT_KEYWORDS: [MentorIntent, string[]][] = [
  ["viva", ["viva", "defense", "defence", "examiner", "justify", "explain why", "present"]],
  ["timeline", ["week", "timeline", "schedule", "time", "deadline", "finish", "semester", "months"]],
  ["scope", ["scope", "cut", "reduce", "simplify", "too much", "too big", "downsize", "minimal"]],
  ["improvements", ["improve", "improvement", "better", "enhance", "enhancement", "upgrade", "extend", "what next", "next step", "stronger", "impress", "stand out"]],
  ["skill_gap", ["don't know", "do not know", "dont know", "learn", "skill", "new to", "no experience", "never used", "unfamiliar"]],
  ["stack", ["stack", "framework", "library", "database", "frontend", "backend", "api", "tool", "language", "deploy"]],
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Word-boundary patterns: short keywords ("time", "api", "cut") must not match
// inside unrelated words ("sometimes", "capital", "execute").
const INTENT_PATTERNS: [MentorIntent, RegExp[]][] = INTENT_KEYWORDS.map(([intent, keywords]) => [
  intent,
  keywords.map((keyword) => new RegExp(`\\b${escapeRegex(keyword).replace(/\s+/g, "\\s+")}\\b`, "i")),
]);

export function classifyIntent(message: string): MentorIntent {
  for (const [intent, patterns] of INTENT_PATTERNS) {
    if (patterns.some((pattern) => pattern.test(message))) return intent;
  }
  return "general";
}
