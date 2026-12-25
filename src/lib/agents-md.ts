import { DOC_PLAN, type DocKey } from "@/lib/docs";
import type { ClientIdea } from "@/lib/types";
import type { GeneratedResult } from "@/lib/workspace";

/**
 * AGENTS.md handoff is composed deterministically from data the app actually
 * has: the generated project, the selected idea and the documents that exist.
 * No extra LLM request is required, and every statement is traceable.
 */
export function buildAgentsMd(
  result: GeneratedResult,
  idea: ClientIdea,
  docs: Partial<Record<DocKey, string>>,
): string {
  const generatedFiles = DOC_PLAN.filter((spec) => (docs[spec.key] ?? "").trim().length > 0).map(
    (spec) => `- \`${spec.file}\` — ${spec.purpose}`,
  );
  const stackLabel = idea.stack.length > 0 ? idea.stack.join(", ") : "the stack chosen in ARCHITECTURE.md";

  const lines = [
    "# AGENTS.md — Implementation handoff",
    "",
    `Project: **${idea.title}**`,
    "",
    `- Domain: ${idea.domain}`,
    `- Difficulty: ${idea.difficulty}`,
    `- Timeline: ${idea.duration_weeks} week${idea.duration_weeks === 1 ? "" : "s"}`,
    `- Chosen stack: ${idea.stack.join(", ") || "not specified"}`,
    "",
    "## Why this project",
    "",
    idea.summary,
    "",
    idea.why_fits,
    "",
    "## Scope of the first build",
    "",
    ...idea.features.map((feature, index) => `${index + 1}. ${feature}`),
    "",
    "## Milestones",
    "",
    ...idea.roadmap.map((step, index) => `${index + 1}. ${step}`),
    "",
    "## Repository rules for coding agents",
    "",
    `- Build with the project's chosen stack: ${stackLabel}. Do not swap in unrelated tools without recording the reason in BRAIN.md.`,
    "- Read the generated documents first: PRD.md defines scope, ARCHITECTURE.md the system design, BRAIN.md the decision log, and PLAN.md / PLAN-DAY.md the build order. Keep the code consistent with them.",
    "- Anything not listed in PRD.md's scope is out of scope until the PRD is updated.",
    "- Never commit API keys, secrets or `.env*` files; keep credentials in server-side environment variables only and out of client bundles.",
    "- Validate input at the server boundary and render model/user text as text, never as raw markup.",
    "- Verify each milestone against its acceptance check before moving on; update the affected documents when a decision changes.",
    "- Keep interfaces accessible: label every interactive control and keep focus states visible.",
    "",
    "## Documents generated for this build",
    "",
    ...(generatedFiles.length > 0 ? generatedFiles : ["- No blueprint documents generated yet."]),
    "",
    "## Skills this build exercises",
    "",
    idea.skills_used.length > 0 ? idea.skills_used.map((skill) => `- ${skill}`).join("\n") : "- Not listed.",
    "",
    `Engine: ${result.provider ?? "fallback template engine"} · source: ${result.source}`,
    "",
  ];
  return lines.join("\n");
}
