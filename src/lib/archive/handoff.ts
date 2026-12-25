import { DOC_DISPLAY, DOC_KEYS, bandLabel, difficultyLabel, weeksLabel } from "@/lib/format";
import type { ClientIdea, ProjectFiles } from "@/lib/types";
import type { Profile } from "@/lib/workspace";

/**
 * Builds the coding-agent handoff (AGENTS.md) in the browser from the five
 * generated documents + the selected idea. It is deliberately labelled as a
 * derived artefact: it is not returned by /api/project-files and it is not one
 * of the five core documents.
 */
export function buildAgentHandoff(idea: ClientIdea, files: ProjectFiles, profile: Profile): string {
  const lines: string[] = [];
  lines.push(`# AGENTS.md — ${idea.title}`);
  lines.push("");
  lines.push(
    "> Assembled in-browser by IdeaForge from the generated project documents and the selected sheet. This handoff is a derived artefact, not an API document. It ships as an extra file in the ZIP and is not one of the five core documents.",
  );
  lines.push("");

  lines.push("## Project facts");
  lines.push("");
  lines.push(`- **Title:** ${idea.title}`);
  lines.push(`- **Domain:** ${idea.domain}`);
  lines.push(`- **Difficulty:** ${difficultyLabel(idea.difficulty)}`);
  lines.push(`- **Duration:** ${weeksLabel(idea.duration_weeks)}`);
  if (idea.fit) lines.push(`- **Fit band:** ${bandLabel(idea.fit.band)}`);
  lines.push("");

  lines.push("## Profile used");
  lines.push("");
  lines.push(
    `- **Interests:** ${profile.interests.length > 0 ? profile.interests.join(", ") : "none provided"}`,
  );
  lines.push(
    `- **Languages:** ${profile.languages.length > 0 ? profile.languages.join(", ") : "none chosen"}`,
  );
  lines.push(
    `- **Layers:** ${profile.layers.length > 0 ? profile.layers.join(", ") : "none chosen"}`,
  );
  lines.push(
    `- **Technologies:** ${profile.skills.length > 0 ? profile.skills.join(", ") : "none selected"}`,
  );
  lines.push(`- **Target difficulty:** ${difficultyLabel(profile.difficulty)}`);
  lines.push(`- **Available time:** ${weeksLabel(profile.duration_weeks)}`);
  if (profile.notes.trim().length > 0) {
    lines.push("");
    lines.push("## Project description (passed verbatim)");
    lines.push("");
    lines.push(profile.notes.trim());
  }
  lines.push("");

  lines.push("## Document pack");
  lines.push("");
  lines.push("| File | Purpose | Characters |");
  lines.push("| --- | --- | --- |");
  for (const key of DOC_KEYS) {
    const content = files[key] ?? "";
    lines.push(`| ${DOC_DISPLAY[key].name} | ${DOC_DISPLAY[key].caption} | ${content.length} |`);
  }
  lines.push("");

  if (idea.features.length > 0) {
    lines.push("## What to build");
    lines.push("");
    idea.features.forEach((feature, index) => {
      lines.push(`${index + 1}. ${feature}`);
    });
    lines.push("");
  }

  if (idea.stack.length > 0 || idea.skills_used.length > 0) {
    lines.push("## Stack");
    lines.push("");
    if (idea.stack.length > 0) lines.push(`- **Stack:** ${idea.stack.join(", ")}`);
    if (idea.skills_used.length > 0) lines.push(`- **Skills used:** ${idea.skills_used.join(", ")}`);
    lines.push("");
  }

  if (idea.roadmap.length > 0) {
    lines.push("## Build order");
    lines.push("");
    idea.roadmap.forEach((step, index) => {
      lines.push(`${index + 1}. ${step}`);
    });
    lines.push("");
  }

  lines.push("## Working agreement for coding agents");
  lines.push("");
  lines.push(
    "1. Read PRD.md, BRAIN.md, ARCHITECTURE.md, PLAN.md and PLAN-DAY.md before writing code.",
  );
  lines.push(
    "2. Treat the documents as the scope contract. If a requirement is missing or ambiguous, record the decision in BRAIN.md rather than inventing scope.",
  );
  lines.push(
    "3. Keep the stack to the technologies listed above; do not add dependencies that the architecture document does not name.",
  );
  lines.push("4. Work through PLAN-DAY.md in order and keep PLAN.md current as work lands.");
  lines.push(
    "5. Stop and surface conflicts between the request and the documents instead of silently choosing a direction.",
  );
  lines.push("");

  return lines.join("\n");
}
