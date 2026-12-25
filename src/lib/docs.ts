/**
 * The five project documents and the order they are generated in.
 *
 * Shared by the browser (Documents workspace queue) and the server
 * (`POST /api/project-files/:doc`, `GET /api/project-files/plan`) so the UI never
 * hardcodes a contract that the prompt layer does not honour.
 */

export const DOC_FILES = ["PRD.md", "BRAIN.md", "ARCHITECTURE.md", "PLAN.md", "PLAN-DAY.md"] as const;

export type DocFile = (typeof DOC_FILES)[number];
export type DocKey = "prd" | "brain" | "architecture" | "plan" | "plan-day";

export interface DocSpec {
  /** Canonical file name used by the ZIP and downloads. */
  file: DocFile;
  /** Short slug accepted by `POST /api/project-files/:doc`. */
  key: DocKey;
  /** Small plate label ("PRD", "BRAIN", "ARCHITECTURE"…). */
  label: string;
  /** Human title used in the request queue. */
  title: string;
  /** One-line purpose shown under the title in the Documents workspace. */
  purpose: string;
}

/**
 * Generation order matters: later documents receive the earlier ones as context,
 * so the product requirements are fixed before architecture/decisions/plans build
 * on them.
 */
export const DOC_PLAN: readonly DocSpec[] = [
  {
    file: "PRD.md",
    key: "prd",
    label: "PRD",
    title: "Product requirements",
    purpose: "Problem, users, scope, requirements and acceptance criteria.",
  },
  {
    file: "ARCHITECTURE.md",
    key: "architecture",
    label: "ARCHITECTURE",
    title: "System design (TDR)",
    purpose: "Components, data model, API surface, security, deployment and trade-offs.",
  },
  {
    file: "BRAIN.md",
    key: "brain",
    label: "BRAIN",
    title: "Working context & decisions",
    purpose: "Decision log with context, options, consequences and open questions.",
  },
  {
    file: "PLAN.md",
    key: "plan",
    label: "PLAN",
    title: "Build plan",
    purpose: "Phases, milestones, dependencies, risks, testing and definition of done.",
  },
  {
    file: "PLAN-DAY.md",
    key: "plan-day",
    label: "PLAN-DAY",
    title: "Day-by-day plan",
    purpose: "Concrete daily tasks derived from the build plan, with checkpoints.",
  },
];

const SLUG_TO_FILE: Record<string, DocFile> = Object.fromEntries(
  DOC_PLAN.flatMap((spec) => [
    [spec.key, spec.file],
    [spec.file.toLowerCase(), spec.file],
    [spec.file.replace(/\.md$/i, "").toLowerCase(), spec.file],
  ]),
) as Record<string, DocFile>;

/** Accepts "prd", "PRD", "PRD.md", "plan-day" … and returns the canonical file. */
export function resolveDocFile(slug: string | null | undefined): DocFile | null {
  if (typeof slug !== "string") return null;
  const key = slug.trim().toLowerCase();
  // Own-property check only: "__proto__" / "constructor" / "toString" must not
  // resolve through the prototype chain.
  return Object.prototype.hasOwnProperty.call(SLUG_TO_FILE, key) ? SLUG_TO_FILE[key] : null;
}

export function docSpecFor(file: DocFile): DocSpec {
  const spec = DOC_PLAN.find((entry) => entry.file === file);
  return spec ?? DOC_PLAN[0];
}

/** Max characters of each already-generated sibling document sent as context. */
export const SIBLING_DOC_CONTEXT_LIMIT = 6000;
