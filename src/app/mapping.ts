import { DEFAULT_ENGINE, type EngineSettings, type Profile } from "@/lib/workspace";
import type { Difficulty } from "@/lib/types";
import { ConfigureForm, type DifficultyChoice, type TimelineChoice } from "@/app/types";

/** The technology catalogue rendered by the Configure screen (source design order). */
export interface TechOption {
  id: string;
  name: string;
  category: "languages" | "frontend" | "backend" | "databases" | "aiml" | "mobile" | "cloud" | "devops" | "devtools";
  icon: string;
  desc: string;
}

export const TECH_CATALOG: TechOption[] = [
  { id: "python", name: "Python", category: "languages", icon: "terminal", desc: "APIs, data & automation" },
  { id: "typescript", name: "TypeScript", category: "languages", icon: "code-2", desc: "Typed web & Node.js" },
  { id: "react", name: "React", category: "frontend", icon: "layout-grid", desc: "Interactive web UI" },
  { id: "nextjs", name: "Next.js", category: "frontend", icon: "globe", desc: "Full-stack React framework" },
  { id: "fastapi", name: "FastAPI", category: "backend", icon: "zap", desc: "Fast Python REST APIs" },
  { id: "nodejs", name: "Node.js", category: "backend", icon: "server", desc: "JavaScript backend runtime" },
  { id: "postgresql", name: "PostgreSQL", category: "databases", icon: "database", desc: "Relational SQL database" },
  { id: "sqlite", name: "SQLite", category: "databases", icon: "hard-drive", desc: "Zero-config local DB" },
  { id: "pytorch", name: "PyTorch", category: "aiml", icon: "cpu", desc: "Deep learning models" },
  { id: "scikitlearn", name: "scikit-learn", category: "aiml", icon: "bar-chart-3", desc: "Classical ML & forecasting" },
  { id: "reactnative", name: "React Native", category: "mobile", icon: "smartphone", desc: "iOS & Android with React" },
  { id: "flutter", name: "Flutter", category: "mobile", icon: "tablet-smartphone", desc: "Cross-platform Dart UI" },
  { id: "aws", name: "AWS", category: "cloud", icon: "cloud", desc: "Cloud hosting & storage" },
  { id: "docker", name: "Docker", category: "devops", icon: "box", desc: "Reproducible containers" },
  { id: "git", name: "Git & GitHub", category: "devtools", icon: "git-branch", desc: "Version control workflows" },
  { id: "tailwind", name: "Tailwind CSS", category: "frontend", icon: "palette", desc: "Utility-first styling system" },
];

export const TECH_CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "languages", label: "Languages" },
  { id: "frontend", label: "Frontend" },
  { id: "backend", label: "Backend" },
  { id: "databases", label: "Databases" },
  { id: "aiml", label: "AI & ML" },
  { id: "mobile", label: "Mobile" },
  { id: "cloud", label: "Cloud" },
  { id: "devops", label: "DevOps" },
  { id: "devtools", label: "Dev Tools" },
] as const;

export const DOMAINS = [
  "Environmental & Civic Tech",
  "Education & Study Tools",
  "Developer Productivity",
  "Open Science & Research",
  "Health & Campus Life",
  "Finance & Personal Budgeting",
  "E-Commerce & Retail Operations",
  "Agriculture & Field Work",
  "Logistics & Transportation",
  "Accessibility & Assistive Tech",
  "Sustainability & Climate Action",
  "Media, Content & Creativity",
  "Security & Privacy",
  "Social & Community Platforms",
  "AI, Data & Automation",
  "Productivity & Workflow Tools",
];

export const EXPERIENCES = ["First real project", "Comfortable with basics", "Built full apps"];
export const APP_TYPES = [
  "Web Application",
  "Mobile App",
  "Progressive Web App",
  "Desktop Application",
  "Browser Extension",
  "API & Backend Service",
  "CLI & Dev Tool",
  "Data & ML Pipeline",
  "AI Agent & Chatbot",
  "Dashboard & Analytics Tool",
  "IoT & Hardware Prototype",
  "Game & Interactive Experience",
];
export const INTEREST_TOGGLES = [
  "Offline-First",
  "Data Visualization",
  "Accessibility",
  "Open Data",
  "AI & Automation",
  "Real-Time Collaboration",
  "Mobile-First",
  "Security & Privacy",
];

export const LEARNING_TOGGLES = [
  "API Design",
  "Testing",
  "Database Modeling",
  "Deployment",
  "System Design",
  "UI/UX Design",
  "Version Control",
  "Performance Tuning",
];

const LAYER_BY_CATEGORY: Record<TechOption["category"], string | null> = {
  languages: null,
  frontend: "Frontend",
  backend: "Backend",
  databases: "Database",
  aiml: "AI/ML",
  mobile: "Mobile",
  cloud: "Cloud",
  devops: "DevOps",
  devtools: "DevOps",
};

const DIFFICULTY: Record<DifficultyChoice, Difficulty> = {
  "Beginner-Friendly": "beginner",
  Intermediate: "medium",
  Advanced: "advanced",
};

export const CUSTOM_WEEKS_MIN = 1;
export const CUSTOM_WEEKS_MAX = 52;

const WEEKS: Record<Exclude<TimelineChoice, "Custom">, number> = {
  "48h Hackathon": 1,
  "2–3 Weeks": 3,
  "6–8 Weeks": 8,
};

/** Parse a typed custom duration into whole weeks, or null when invalid/empty. */
export function parseCustomWeeks(raw: string | number | null | undefined): number | null {
  const text = typeof raw === "number" ? String(raw) : String(raw ?? "").trim();
  if (!/^\d+$/.test(text)) return null;
  const weeks = Number(text);
  if (!Number.isFinite(weeks) || weeks < CUSTOM_WEEKS_MIN || weeks > CUSTOM_WEEKS_MAX) return null;
  return weeks;
}

/** Weeks for a chosen timeline (preset or custom), or null while unset/invalid. */
export function weeksForTimeline(
  timeline: TimelineChoice | "",
  customWeeks?: string | number | null,
): number | null {
  if (!timeline) return null;
  if (timeline === "Custom") return parseCustomWeeks(customWeeks);
  return WEEKS[timeline];
}

/** Human label for the chosen timeline, including a resolved custom length. */
export function timelineLabel(timeline: TimelineChoice | "", customWeeks?: string | number | null): string {
  if (!timeline) return "";
  if (timeline === "Custom") {
    const weeks = parseCustomWeeks(customWeeks);
    if (weeks === null) return "Custom";
    return `${weeks} ${weeks === 1 ? "week" : "weeks"}`;
  }
  return timeline;
}

/** Resolve a selected tech's display name and category (presets and custom tech). */
function techInfo(form: ConfigureForm, id: string): { name: string; category: string } | null {
  const preset = TECH_CATALOG.find((tech) => tech.id === id);
  if (preset) return { name: preset.name, category: preset.category };
  const custom = form.customTech.find((tech) => tech.id === id);
  return custom ? { name: custom.name, category: custom.category } : null;
}

/** Translate the Configure screen into the server's generation profile. */
export function configureToProfile(form: ConfigureForm): Profile {
  const chosen = form.tech
    .map((id) => techInfo(form, id))
    .filter((entry): entry is { name: string; category: string } => entry !== null);

  const languages = chosen
    .filter((entry) => entry.category === "languages")
    .map((entry) => entry.name);

  const skills = chosen
    .filter((entry) => entry.category !== "languages")
    .map((entry) => entry.name);

  const layers = Array.from(
    new Set(
      chosen
        .map((entry) => LAYER_BY_CATEGORY[entry.category as TechOption["category"]] ?? null)
        .filter((layer): layer is string => Boolean(layer)),
    ),
  );

  const stackLabel = chosen.map((entry) => entry.name).join(", ");

  const timeLabel = timelineLabel(form.timeline, form.customWeeks);
  const resolvedWeeks = weeksForTimeline(form.timeline, form.customWeeks);

  let notes: string;
  if (form.mode === "customized") {
    const shape = [form.appType, form.domain, timeLabel, form.format].filter(Boolean).join(" · ");
    const parts = [
      form.custom.problem.trim() ? `Problem: ${form.custom.problem.trim()}` : "",
      form.custom.requirements.trim() ? `Requirements: ${form.custom.requirements.trim()}` : "",
      form.custom.audience.trim() ? `Audience: ${form.custom.audience.trim()}` : "",
      form.custom.functionality.trim() ? `Preferred functionality: ${form.custom.functionality.trim()}` : "",
      form.custom.restrictions.trim() ? `Constraints: ${form.custom.restrictions.trim()}` : "",
      form.custom.instructions.trim() ? `Additional instructions: ${form.custom.instructions.trim()}` : "",
      form.experience ? `Experience: ${form.experience}.` : "",
      form.learning.length > 0 ? `Learning goals: ${form.learning.join(", ")}.` : "",
      form.interests.length > 0 ? `Focus areas: ${form.interests.join(", ")}.` : "",
      shape ? `Project shape: ${shape}.` : "",
      `Selected stack: ${stackLabel || "none"}.`,
    ];
    notes = parts.filter(Boolean).join("\n");
  } else {
    const shape = form.appType
      ? `Build a ${form.appType.toLowerCase()}${form.domain ? ` for the ${form.domain.toLowerCase()} domain` : ""}.`
      : form.domain
        ? `Build a project for the ${form.domain.toLowerCase()} domain.`
        : "";
    const calibration = [form.difficulty, timeLabel, form.format, form.experience.toLowerCase()]
      .filter(Boolean)
      .join(", ");
    notes = [
      shape,
      `Selected stack: ${stackLabel || "no specific technologies"}.`,
      calibration ? `Calibration: ${calibration}.` : "",
      form.learning.length > 0 ? `Learning goals: ${form.learning.join(", ")}.` : "",
      form.interests.length > 0 ? `Focus areas: ${form.interests.join(", ")}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  return {
    interests: Array.from(new Set([form.domain, ...form.interests])).filter(Boolean),
    // Learning goals travel as skills so fit matching and prompts see them in both modes.
    skills: Array.from(new Set([...skills, ...form.learning])).filter(Boolean),
    languages,
    layers,
    // Falls back only while the form is incomplete; generation is gated in the UI.
    difficulty: form.difficulty ? DIFFICULTY[form.difficulty] : "medium",
    duration_weeks: resolvedWeeks ?? 3,
    notes: notes.slice(0, 1000),
  };
}

export function configureToEngine(): EngineSettings {
  return { ...DEFAULT_ENGINE };
}
