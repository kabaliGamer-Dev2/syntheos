import type { ClientIdea, FitBand } from "@/lib/types";

/** Presentation model derived ONLY from real API fields (never invented content). */
export interface IdeaView {
  idea: ClientIdea;
  index: number;
  label: string;
  shortTitle: string;
  subtitle: string;
  angle: string;
  approach: string;
  difficultyLabel: string;
  durationLabel: string;
  weeks: number;
  summary: string;
  whyFits: string;
  features: string[];
  stack: string[];
  skills: string[];
  roadmap: string[];
  band: FitBand | null;
  bandLabel: string;
  matchedInterests: string[];
  matchedSkills: string[];
}

const DIFFICULTY_LABEL: Record<string, string> = {
  low: "Beginner-Friendly",
  beginner: "Beginner-Friendly",
  medium: "Intermediate",
  high: "Advanced",
  advanced: "Advanced",
};

const BAND_LABEL: Record<FitBand, string> = {
  excellent: "Excellent fit",
  strong: "Strong fit",
  moderate: "Balanced fit",
  weak: "Exploratory fit",
};

export function splitTitle(title: string): { short: string; subtitle: string } {
  const parts = title.split(/\s+[—–-]\s+/);
  if (parts.length > 1) {
    return { short: parts[0].trim(), subtitle: parts.slice(1).join(" — ").trim() };
  }
  return { short: title.trim(), subtitle: "" };
}

export function ideaView(idea: ClientIdea, index: number): IdeaView {
  const title = splitTitle(idea.title);
  const band = idea.fit?.band ?? null;
  return {
    idea,
    index,
    label: `0${index + 1}`,
    shortTitle: title.short,
    subtitle: title.subtitle || idea.domain,
    angle: band !== null ? BAND_LABEL[band] : `Direction 0${index + 1}`,
    approach: idea.stack.slice(0, 3).join(" · ") || "Layered stack",
    difficultyLabel: DIFFICULTY_LABEL[idea.difficulty] ?? idea.difficulty,
    durationLabel: `${idea.duration_weeks} week${idea.duration_weeks === 1 ? "" : "s"}`,
    weeks: idea.duration_weeks,
    summary: idea.summary,
    whyFits: idea.why_fits,
    features: idea.features,
    stack: idea.stack,
    skills: idea.skills_used,
    roadmap: idea.roadmap,
    band,
    bandLabel: band !== null ? BAND_LABEL[band] : "Fit not scored",
    matchedInterests: idea.fit?.matched_interests ?? [],
    matchedSkills: idea.fit?.matched_skills ?? [],
  };
}

export interface SpecRow {
  feature: string;
  phase: string;
  skills: string;
  priority: "P0" | "P1";
}

/** Feature table rows: feature (real), roadmap phase (real), skills (real), priority (positional). */
export function specRows(view: IdeaView): SpecRow[] {
  return view.features.map((feature, index) => ({
    feature,
    phase: view.roadmap[index] ?? view.roadmap[view.roadmap.length - 1] ?? "Core build",
    skills: view.skills.slice(index, index + 2).join(" · ") || view.stack.slice(0, 2).join(" · ") || "—",
    priority: index < 2 ? "P0" : "P1",
  }));
}

/** A stable list of the three generated ideas, in API order. */
export function ideaViews(ideas: ClientIdea[]): IdeaView[] {
  return ideas.map((idea, index) => ideaView(idea, index));
}
