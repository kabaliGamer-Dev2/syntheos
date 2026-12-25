import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/app/store";
import { useRoute, PAGE_HASH, onHashLink } from "@/app/routes";
import {
  APP_TYPES,
  DOMAINS,
  EXPERIENCES,
  INTEREST_TOGGLES,
  LEARNING_TOGGLES,
  TECH_CATALOG,
  TECH_CATEGORIES,
  CUSTOM_WEEKS_MAX,
  CUSTOM_WEEKS_MIN,
  parseCustomWeeks,
  timelineLabel,
  weeksForTimeline,
} from "@/app/mapping";
import type { CustomBrief, DifficultyChoice, FormatChoice, TimelineChoice } from "@/app/types";
import { Icon } from "@/components/Icon";
import { TechLogo } from "@/components/TechLogo";
import { SelectMenu } from "@/components/shared/SelectMenu";

const LIME = "#A3C962";

const DIFFICULTIES: { value: DifficultyChoice; label: string; hint: string }[] = [
  { value: "Beginner-Friendly", label: "Beginner", hint: "Guided build" },
  { value: "Intermediate", label: "Intermediate", hint: "Comfortable scope" },
  { value: "Advanced", label: "Advanced", hint: "Production-ready" },
];

const TIMELINES: { value: TimelineChoice; label: string; hint: string }[] = [
  { value: "48h Hackathon", label: "48 hours", hint: "Sprint" },
  { value: "2–3 Weeks", label: "2–3 weeks", hint: "Course" },
  { value: "6–8 Weeks", label: "6–8 weeks", hint: "Capstone" },
  { value: "Custom", label: "Custom length", hint: "Set your own weeks" },
];

const EXPERIENCE_LABEL: Record<string, string> = {
  "First real project": "First project",
  "Comfortable with basics": "Basics",
  "Built full apps": "Shipped apps",
};

const FORMATS: FormatChoice[] = ["Individual", "Team (2–4)"];

const EMPTY_BRIEF: CustomBrief = {
  problem: "",
  requirements: "",
  audience: "",
  functionality: "",
  restrictions: "",
  instructions: "",
};

const FIELD_META: {
  key: keyof CustomBrief;
  label: string;
  icon: string;
  placeholder: string;
  multiline?: boolean;
  span: string;
}[] = [
  {
    key: "problem",
    label: "Problem",
    icon: "alert-circle",
    multiline: true,
    span: "md:col-span-7",
    placeholder: "e.g. Field biology students lose observations without Wi-Fi.",
  },
  {
    key: "requirements",
    label: "Requirements",
    icon: "check-circle-2",
    multiline: true,
    span: "md:col-span-5",
    placeholder: "e.g. Must work offline and export CSV.",
  },
  { key: "audience", label: "Audience", icon: "users", span: "md:col-span-4", placeholder: "e.g. Ecology students & lab TAs" },
  {
    key: "functionality",
    label: "Functionality",
    icon: "zap",
    span: "md:col-span-4",
    placeholder: "e.g. Photo tagging, offline queue",
  },
  {
    key: "restrictions",
    label: "Restrictions",
    icon: "wrench",
    span: "md:col-span-4",
    placeholder: "e.g. No paid cloud APIs",
  },
  {
    key: "instructions",
    label: "Extra instructions",
    icon: "file-text",
    span: "md:col-span-12",
    placeholder: "e.g. Include unit-test milestones",
  },
];

const BRIEF_PRESETS: { id: string; name: string; note: string; icon: string; values: CustomBrief }[] = [
  {
    id: "field-tool",
    name: "Offline field tool",
    note: "Works without signal, exports later",
    icon: "hard-drive",
    values: {
      problem: "Field students lose their observations when working without reliable Wi-Fi.",
      requirements: "Must work offline in a browser, queue changes locally and export clean CSV datasets.",
      audience: "Ecology students and lab teaching assistants",
      functionality: "Photo tagging, offline capture queue, CSV export",
      restrictions: "No paid cloud APIs",
      instructions: "Include unit-test milestones and a sync conflict strategy",
    },
  },
  {
    id: "campus-dashboard",
    name: "Campus insight board",
    note: "Turns open data into a decision view",
    icon: "bar-chart-3",
    values: {
      problem: "Campus teams cannot see the patterns hidden in scattered open datasets.",
      requirements: "Role-based views, fast filters and charts that stay readable on a laptop.",
      audience: "Student affairs staff and student researchers",
      functionality: "Filters, comparable charts, saved views",
      restrictions: "Open datasets only, no personal data",
      instructions: "Document the data sources and their update cadence",
    },
  },
  {
    id: "api-service",
    name: "API service",
    note: "A small, well-documented backend",
    icon: "server",
    values: {
      problem: "Student projects need a dependable API they can run and explain in a review.",
      requirements: "Typed REST endpoints, input validation, tests and generated API docs.",
      audience: "Student developers on the same capstone team",
      functionality: "CRUD endpoints, health checks, seeded sample data",
      restrictions: "Runs locally with one command",
      instructions: "Cover the happy path and one failure case in tests",
    },
  },
];

const INTEREST_ICONS: Record<string, string> = {
  "Offline-First": "hard-drive",
  "Data Visualization": "bar-chart-3",
  Accessibility: "user",
  "Open Data": "globe",
  "AI & Automation": "cpu",
  "Real-Time Collaboration": "users",
  "Mobile-First": "smartphone",
  "Security & Privacy": "shield-check",
};

const LEARNING_ICONS: Record<string, string> = {
  "API Design": "server",
  Testing: "check-circle-2",
  "Database Modeling": "database",
  Deployment: "cloud",
  "System Design": "layers",
  "UI/UX Design": "palette",
  "Version Control": "git-branch",
  "Performance Tuning": "gauge",
};

const LABEL = "font-label text-[12.5px] font-medium text-muted-forest";

type StepId = "stack" | "scope" | "focus" | "brief";

const STEPS: {
  id: StepId;
  n: string;
  label: string;
  title: string;
  caption: string;
  icon: string;
}[] = [
  { id: "stack", n: "01", label: "Stack", title: "Choose the stack", caption: "Sixteen technologies, real logos", icon: "layers" },
  { id: "scope", n: "02", label: "Scope", title: "Calibrate the build", caption: "Difficulty, time and work shape", icon: "sliders-horizontal" },
  { id: "focus", n: "03", label: "Focus", title: "Set focus areas", caption: "Interests and skills to practise", icon: "compass" },
  { id: "brief", n: "04", label: "Brief", title: "Shape the brief", caption: "Automatic or fully customised", icon: "file-text" },
];

function StepBadge({ step }: { step: string }) {
  return (
    <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#A3C962] px-2 font-label text-[11px] font-semibold tracking-[0.08em] text-deep-forest tabular-nums">
      {step}
    </span>
  );
}

function Panel({
  id,
  step,
  title,
  caption,
  action,
  children,
  delay = 0,
}: {
  id?: string;
  step: string;
  title: string;
  caption?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <section
      id={id}
      className="hero-enter scroll-mt-24 rounded-2xl border border-deep-forest/12 bg-warm-white/75 shadow-[0_24px_60px_-48px_rgba(20,41,27,0.45)] backdrop-blur-[1px]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex flex-wrap items-start justify-between gap-space-4 px-5 pt-5 pb-4 border-b border-deep-forest/8">
        <div className="flex items-start gap-4">
          <StepBadge step={step} />
          <div>
            <h2 className="font-display font-semibold text-[20px] leading-7 tracking-[-0.015em] text-deep-forest">
              {title}
            </h2>
            {caption && <p className="font-body text-[13px] leading-6 text-muted-ink mt-1 max-w-[52ch]">{caption}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}

const OPTION_ICONS: Record<string, string> = {
  "Beginner-Friendly": "sprout",
  Intermediate: "gauge",
  Advanced: "rocket",
  "48h Hackathon": "timer",
  "2–3 Weeks": "calendar-days",
  "6–8 Weeks": "calendar-range",
  Custom: "sliders-horizontal",
  Individual: "user",
  "Team (2–4)": "users",
  "First real project": "book-open",
  "Comfortable with basics": "hammer",
  "Built full apps": "badge-check",
};

function optionIcon(value: string): string {
  return OPTION_ICONS[value] ?? "circle";
}

function formatChars(count: number): string {
  return count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count);
}

function SegmentedGroup<T extends string>({
  legend,
  value,
  options,
  onChange,
  columnsClassName = "grid-cols-1 sm:grid-cols-3",
}: {
  legend: string;
  value: T | "";
  options: { value: T; label?: string; hint?: string }[];
  onChange: (next: T) => void;
  columnsClassName?: string;
}) {
  const selected = value ? options.find((o) => o.value === value) : undefined;

  return (
    <fieldset className="flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <legend className="font-label text-[12.5px] font-medium text-muted-forest">{legend}</legend>
        {selected ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/[0.08] px-2.5 py-1 font-label text-[11px] font-semibold text-primary">
            <span className="w-1 h-1 rounded-full bg-primary" aria-hidden="true" />
            {selected.label ?? selected.value}
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-dashed border-deep-forest/20 px-2.5 py-1 font-label text-[11px] text-muted-forest">
            Not chosen yet
          </span>
        )}
      </div>
      <div className={`grid gap-3 ${columnsClassName}`}>
        {options.map((option) => {
          const active = option.value === value;
          const icon = optionIcon(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={
                "group relative flex min-h-[112px] flex-col rounded-xl border px-4 py-4 text-left transition-all duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary " +
                (active
                  ? "border-primary/45 bg-primary/[0.10] shadow-[0_0_0_1px_rgba(28,107,73,0.10),0_16px_30px_-24px_rgba(20,41,27,0.35)]"
                  : "border-deep-forest/10 bg-[#FCFAF4] hover:border-deep-forest/22 hover:bg-warm-white motion-safe:hover:-translate-y-[1px]")
              }
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={
                    "inline-flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-[220ms] " +
                    (active
                      ? "bg-deep-forest text-[#C9E58A]"
                      : "bg-surface-container-low text-muted-forest group-hover:bg-primary/8 group-hover:text-primary")
                  }
                >
                  <Icon name={icon} className="w-[18px] h-[18px]" strokeWidth={1.8} />
                </span>
                <span
                  className={
                    "inline-flex h-5 w-5 items-center justify-center rounded-full transition-all duration-[220ms] " +
                    (active
                      ? "bg-[#A3C962] text-deep-forest scale-100"
                      : "border border-deep-forest/15 text-transparent scale-90 group-hover:scale-100 group-hover:text-muted-forest/40")
                  }
                  aria-hidden="true"
                >
                  <Icon name="check" className="w-3 h-3" strokeWidth={2.75} />
                </span>
              </div>
              <span className="mt-4 block font-label text-[14px] font-semibold leading-tight text-deep-forest">
                {option.label ?? option.value}
              </span>
              {option.hint && (
                <span className="mt-1 block font-body text-[12px] leading-5 text-muted-ink">
                  {option.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (next: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col gap-3 min-w-0">
      <span className={LABEL}>{label}</span>
      <SelectMenu
        ariaLabel={label}
        value={value}
        options={options.map((option) => ({ value: option, label: option }))}
        onChange={onChange}
        placeholder={placeholder}
        variant="field"
      />
    </div>
  );
}

function FocusTile({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        active
          ? "group relative flex min-h-[96px] flex-col items-start gap-3 rounded-xl border border-primary/45 bg-primary/[0.10] px-4 py-4 text-left text-deep-forest transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          : "group relative flex min-h-[96px] flex-col items-start gap-3 rounded-xl border border-deep-forest/10 bg-[#FCFAF4] px-4 py-4 text-left transition-all duration-200 ease-out hover:border-deep-forest/25 hover:bg-warm-white motion-safe:hover:-translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      }
    >
      <span
        className={
          active
            ? "inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-warm-white shrink-0"
            : "inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container-low text-muted-forest shrink-0 transition-colors duration-200 group-hover:text-primary"
        }
      >
        <Icon name={icon} className="w-[18px] h-[18px]" strokeWidth={1.8} />
      </span>
      <span className="font-label text-[13px] font-semibold leading-snug pr-6">{label}</span>
      <span
        className={
          active
            ? "absolute top-3.5 right-3.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#A3C962] text-deep-forest transition-all duration-200"
            : "absolute top-3.5 right-3.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-deep-forest/15 transition-all duration-200 opacity-0 group-hover:opacity-100"
        }
        aria-hidden="true"
      >
        {active && <Icon name="check" className="w-3 h-3" strokeWidth={2.75} />}
      </span>
    </button>
  );
}

function FieldTile({
  field,
  value,
  onChange,
}: {
  field: (typeof FIELD_META)[number];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <label
      className={`group flex flex-col gap-3 rounded-xl border border-deep-forest/10 bg-[#FCFAF4] px-4 py-4 transition-all duration-200 focus-within:border-primary/35 focus-within:ring-2 focus-within:ring-primary/10 ${field.span}`}
    >
      <span className="flex items-center justify-between gap-3">
        <span className={LABEL}>{field.label}</span>
        <Icon name={field.icon} className="w-4 h-4 text-muted-forest/70" strokeWidth={1.8} />
      </span>
      {field.multiline ? (
        <textarea
          rows={3}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          className="resize-none bg-transparent font-body text-[14px] leading-6 text-deep-forest placeholder:text-muted-forest/55 focus:outline-none"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          className="h-8 bg-transparent font-body text-[14px] text-deep-forest placeholder:text-muted-forest/55 focus:outline-none"
        />
      )}
    </label>
  );
}

export default function ConfigurePage() {
  const { navigate } = useRoute();
  const { configure, updateConfigure, generate, cancelGenerate, stream, generated } = useApp();

  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState("languages");
  const [busy, setBusy] = useState(false);
  const [activeStep, setActiveStep] = useState<StepId>("stack");
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const weeks = weeksForTimeline(configure.timeline, configure.customWeeks);
  const timeLabel = timelineLabel(configure.timeline, configure.customWeeks);
  const selectedTech = useMemo(
    () =>
      configure.tech
        .map((id) => {
          const preset = TECH_CATALOG.find((tech) => tech.id === id);
          if (preset) return { id, name: preset.name, desc: preset.desc };
          const custom = configure.customTech.find((tech) => tech.id === id);
          return custom ? { id, name: custom.name, desc: custom.category } : null;
        })
        .filter((entry): entry is { id: string; name: string; desc: string } => entry !== null),
    [configure.tech, configure.customTech],
  );

  const filteredTech = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return TECH_CATALOG.filter((tech) => {
      const inCategory = category === "all" || tech.category === category;
      const inQuery =
        !needle || tech.name.toLowerCase().includes(needle) || tech.desc.toLowerCase().includes(needle);
      return inCategory && inQuery;
    });
  }, [category, query]);

  const toggleTech = (id: string) => {
    if (configure.tech.includes(id)) {
      updateConfigure({
        tech: configure.tech.filter((entry) => entry !== id),
        // Removing a custom technology drops its record too, so a later custom
        // entry with a similar name never resurrects a stale name/category.
        ...(id.startsWith("custom-")
          ? { customTech: configure.customTech.filter((tech) => tech.id !== id) }
          : {}),
      });
    } else {
      updateConfigure({ tech: [...configure.tech, id] });
    }
  };

  const toggleList = (field: "interests" | "learning", value: string) => {
    const current = configure[field];
    updateConfigure({
      [field]: current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value],
    });
  };

  const addCustomTech = () => {
    const name = customName.trim();
    if (!name) return;
    const key = name.toLowerCase();
    // Same technology already chosen as custom or preset: just (re)select it.
    const existing = configure.customTech.find((tech) => tech.name.toLowerCase() === key);
    if (existing) {
      if (!configure.tech.includes(existing.id)) updateConfigure({ tech: [...configure.tech, existing.id] });
      setCustomName("");
      return;
    }
    const preset = TECH_CATALOG.find((tech) => tech.name.toLowerCase() === key);
    if (preset) {
      if (!configure.tech.includes(preset.id)) updateConfigure({ tech: [...configure.tech, preset.id] });
      setCustomName("");
      return;
    }
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "tech";
    const base = `custom-${slug}`;
    let id = base;
    let suffix = 2;
    while (
      configure.customTech.some((tech) => tech.id === id) ||
      TECH_CATALOG.some((tech) => tech.id === id)
    ) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    updateConfigure({
      customTech: [...configure.customTech, { id, name, category: customCategory }],
      tech: [...configure.tech, id],
    });
    setCustomName("");
  };

  const activePreset =
    BRIEF_PRESETS.find((preset) =>
      FIELD_META.every((field) => configure.custom[field.key] === preset.values[field.key]),
    )?.id ?? null;

  const streamBusy = stream.status === "streaming" || busy;
  const stepIndex = STEPS.findIndex((step) => step.id === activeStep);
  const prevStep = stepIndex > 0 ? STEPS[stepIndex - 1] : null;
  const nextStep = stepIndex < STEPS.length - 1 ? STEPS[stepIndex + 1] : null;

  // Nothing is preselected: generation waits until every required choice is made.
  const missing: string[] = [];
  if (selectedTech.length === 0) missing.push("at least one technology");
  if (!configure.difficulty) missing.push("difficulty");
  if (!configure.timeline) {
    missing.push("available time");
  } else if (configure.timeline === "Custom" && weeks === null) {
    missing.push(`a custom length of ${CUSTOM_WEEKS_MIN}–${CUSTOM_WEEKS_MAX} weeks`);
  }
  if (!configure.format) missing.push("working format");
  if (!configure.experience) missing.push("your experience");
  if (!configure.domain) missing.push("a domain");
  if (!configure.appType) missing.push("a project shape");
  if (!configure.mode) missing.push("how the brief is written");
  if (
    configure.mode === "customized" &&
    !Object.values(configure.custom).some((value) => value.trim().length > 0)
  ) {
    missing.push("at least one custom brief field");
  }
  const ready = missing.length === 0;

  const runGenerate = async () => {
    if (streamBusy || !ready) return;
    setBusy(true);
    const ok = await generate();
    if (!aliveRef.current) return;
    setBusy(false);
    // Once the AI has answered properly, move the visitor to the results page.
    if (ok) navigate("ideas");
  };

  const stackSummary =
    selectedTech.length > 0 ? selectedTech.map((tech) => tech.name).join(", ") : "no technologies yet";
  const briefSummary = [
    selectedTech.length > 0 ? stackSummary : "No technologies yet",
    timeLabel,
    configure.difficulty,
    configure.domain,
  ]
    .filter(Boolean)
    .join(" · ");

  const setCustomWeeks = (raw: string) => {
    updateConfigure({ customWeeks: raw.replace(/[^\d]/g, "").slice(0, 3) });
  };

  const nudgeCustomWeeks = (delta: number) => {
    const raw = configure.customWeeks.trim();
    const numeric = Number(raw);
    // Clamp an out-of-range raw value (e.g. unblurred "99") into the valid range
    // before nudging; empty/invalid input starts from the minimum.
    const base =
      raw === "" || !Number.isFinite(numeric)
        ? delta > 0
          ? CUSTOM_WEEKS_MIN - 1
          : CUSTOM_WEEKS_MIN + 1
        : Math.min(CUSTOM_WEEKS_MAX, Math.max(CUSTOM_WEEKS_MIN, Math.round(numeric)));
    const next = Math.min(CUSTOM_WEEKS_MAX, Math.max(CUSTOM_WEEKS_MIN, base + delta));
    updateConfigure({ customWeeks: String(next) });
  };

  const commitCustomWeeks = () => {
    if (configure.customWeeks === "") return;
    const parsed = parseCustomWeeks(configure.customWeeks);
    // Clamp numeric input into the valid range (0 → 1, 99 → 52); only a
    // non-numeric value falls back to the default 4-week plan.
    const numeric = Number(configure.customWeeks);
    updateConfigure({
      customWeeks: String(
        parsed ?? (Number.isFinite(numeric) ? Math.min(CUSTOM_WEEKS_MAX, Math.max(CUSTOM_WEEKS_MIN, numeric)) : 4),
      ),
    });
  };

  return (
    <main id="main-content" tabIndex={-1} className="configure-canvas flex-1 w-full focus:outline-none">
      <div className="w-full min-h-full">
        <div className="w-full max-w-[1280px] mx-auto px-space-4 sm:px-space-6 lg:px-space-10 pt-10 sm:pt-14 pb-20">
          <header className="hero-enter pb-10 border-b border-deep-forest/10">
            <div className="flex flex-col items-center text-center">
              <p className="inline-flex items-center gap-3 font-body text-[13px] text-muted-forest">
                <span className="inline-flex h-6 items-center rounded-full border border-deep-forest/12 bg-warm-white/70 px-2.5 font-label text-[11px] font-semibold text-deep-forest">
                  01 / 04
                </span>
                Configuration
              </p>

              <h1 className="mt-6 mx-auto max-w-[900px] text-balance font-display font-semibold text-[clamp(2.6rem,5vw,4.5rem)] leading-[0.95] tracking-[-0.04em] text-deep-forest">
                Shape the brief. <span className="text-primary/85">Build the blueprint.</span>
              </h1>

              <p className="mt-6 mx-auto max-w-[620px] text-pretty font-body text-[17px] leading-[1.8] text-muted-ink sm:text-[18px]">
                Choose your stack, set the scope, and turn a rough direction into three ranked project ideas with a blueprint you can defend.
              </p>
            </div>

            {/* Journey — same node language as the landing page */}
            <ol className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-2 max-w-[1000px] mx-auto">
              {STEPS.map((item, index) => {
                const isActive = activeStep === item.id;
                return (
                <li key={item.n} className="relative flex flex-col items-center text-center px-space-2">
                  {index < 3 && (
                    <span aria-hidden="true" className="hidden lg:inline-flex absolute top-9 -right-3 text-deep-forest/20">
                      <Icon name="arrow-right" className="w-4 h-4" strokeWidth={1.75} />
                    </span>
                  )}
                  <a
                    href="#workbench"
                    onClick={(event) => {
                      event.preventDefault();
                      setActiveStep(item.id);
                      document.getElementById("workbench")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    aria-current={isActive ? "step" : undefined}
                    className="group flex flex-col items-center rounded-xl px-2 pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span
                      className={
                        "font-display font-semibold leading-none tabular-nums select-none text-[clamp(3.25rem,4.8vw,4.5rem)] tracking-[-0.03em] transition-colors duration-200 group-hover:text-primary/40 " +
                        (isActive ? "text-primary/45" : "text-deep-forest/20")
                      }
                    >
                      {item.n}
                    </span>
                    <span
                      className={
                        "relative -mt-7 inline-flex items-center justify-center w-14 h-14 rounded-full border shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 " +
                        (isActive
                          ? "border-[#A3C962] bg-[#A3C962] text-deep-forest"
                          : "border-deep-forest/20 bg-warm-white/85 text-primary group-hover:border-primary/45 group-hover:bg-warm-white")
                      }
                    >
                      <Icon name={item.icon} className="w-6 h-6" strokeWidth={1.75} />
                    </span>
                    <span
                      className={
                        "font-label text-[11px] font-semibold uppercase tracking-[0.2em] mt-space-3 transition-colors " +
                        (isActive ? "text-primary" : "text-muted-forest")
                      }
                    >
                      {item.label}
                    </span>
                    <span className="font-title text-[17px] leading-tight text-deep-forest mt-space-1">{item.title}</span>
                    <span className="font-body text-[13px] leading-5 text-muted-ink mt-space-1 max-w-[26ch]">{item.caption}</span>
                  </a>
                </li>
                );
              })}
            </ol>
          </header>

          <div id="workbench" className="mt-8 scroll-mt-24">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              {/* ACTIVE STEP */}
              <div className="flex min-w-0 flex-col gap-5">
              {activeStep === "stack" && (
              <Panel
                id="stack"
                step="01"
                title="Your stack"
                caption="Pick the technologies your project should be built with. Click to add or remove."
                delay={60}
                action={
                  <span className="inline-flex items-center gap-2 rounded-full border border-deep-forest/12 bg-warm-white px-3 py-1.5 font-label text-[12px] text-deep-forest tabular-nums shadow-[0_6px_16px_-14px_rgba(20,41,27,0.4)]">
                    <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
                    {selectedTech.length} selected
                  </span>
                }
              >
                <div className="flex flex-col gap-5">
                  {/* search + custom */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <label className="relative flex-1">
                      <span className="sr-only">Search technologies</span>
                      <Icon
                        name="search"
                        className="w-4 h-4 text-muted-forest absolute left-4 top-1/2 -translate-y-1/2"
                        strokeWidth={2}
                      />
                      <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search technologies…"
                        className="w-full h-11 rounded-xl border border-deep-forest/12 bg-warm-white pl-10 pr-4 font-body text-[14px] text-deep-forest placeholder:text-muted-forest/60 transition-all duration-200 hover:border-deep-forest/25 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomOpen((open) => !open)}
                      aria-expanded={customOpen}
                      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-deep-forest/15 bg-transparent px-5 font-label text-[13px] font-semibold text-deep-forest transition-all duration-200 hover:bg-warm-white hover:border-deep-forest/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Icon name="plus" className="w-4 h-4" strokeWidth={2.25} />
                      Custom tech
                    </button>
                  </div>

                  {/* categories */}
                  <div className="flex flex-wrap gap-2">
                    {TECH_CATEGORIES.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        aria-pressed={category === entry.id}
                        onClick={() => setCategory(entry.id)}
                        className={
                          category === entry.id
                            ? "rounded-lg bg-deep-forest px-3.5 py-2 font-label text-[12px] font-semibold text-warm-white transition-all duration-200"
                            : "rounded-lg border border-deep-forest/10 bg-warm-white/60 px-3.5 py-2 font-label text-[12px] text-muted-forest transition-all duration-200 hover:border-deep-forest/25 hover:text-deep-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        }
                      >
                        {entry.label}
                      </button>
                    ))}
                  </div>

                  {/* custom tech composer — an editorial form line, not a boxed card */}
                  <div
                    className="grid transition-all duration-300 ease-out"
                    style={{ gridTemplateRows: customOpen ? "1fr" : "0fr", opacity: customOpen ? 1 : 0 }}
                    aria-hidden={!customOpen}
                    inert={!customOpen}
                  >
                    <div className="overflow-hidden">
                      <div className="flex flex-col gap-3 border-y border-deep-forest/15 py-3 sm:flex-row sm:items-center sm:gap-4">
                        <div className="flex flex-1 items-center gap-2.5">
                          <Icon name="plus" className="w-4 h-4 shrink-0 text-primary" strokeWidth={2.25} />
                          <input
                            type="text"
                            value={customName}
                            onChange={(event) => setCustomName(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                addCustomTech();
                              }
                            }}
                            placeholder="Type a technology — Rust, Supabase, Three.js…"
                            aria-label="Custom technology name"
                            className="h-8 w-full bg-transparent font-body text-[13.5px] text-deep-forest placeholder:text-muted-forest/55 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-3 sm:justify-end">
                          <div className="flex items-center gap-1.5 border-l border-deep-forest/12 pl-3">
                            <span className="font-body text-[12px] text-muted-forest">as</span>
                            <SelectMenu
                              ariaLabel="Custom technology category"
                              value={customCategory}
                              options={TECH_CATEGORIES.filter((entry) => entry.id !== "all").map((entry) => ({
                                value: entry.id,
                                label: entry.label,
                              }))}
                              onChange={setCustomCategory}
                              variant="compact"
                              align="right"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={addCustomTech}
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-deep-forest px-3.5 font-label text-[11.5px] font-semibold text-warm-white transition-colors duration-200 hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            Add
                            <Icon name="arrow-right" className="w-3 h-3" strokeWidth={2.25} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* selected stack — a shelf of loaded technologies */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-body text-[12.5px] text-muted-forest">
                        {selectedTech.length > 0
                          ? `${selectedTech.length} in your stack`
                          : "Your stack"}
                      </span>
                      {selectedTech.length > 0 && (
                        <button
                          type="button"
                          onClick={() => updateConfigure({ tech: [], customTech: [] })}
                          className="font-label text-[11px] text-muted-forest underline-offset-4 transition-colors hover:text-deep-forest hover:underline"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedTech.length > 0 ? (
                        selectedTech.map((tech) => (
                          <span
                            key={tech.id}
                            className="group/chip inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-deep-forest/10 bg-pale-sage/45 pl-1.5 pr-1.5 font-label text-[12px] text-deep-forest transition-colors duration-200 hover:border-deep-forest/25 hover:bg-pale-sage/70"
                          >
                            <span className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-warm-white shrink-0">
                              <TechLogo id={tech.id} className="w-4 h-4" />
                            </span>
                            {tech.name}
                            <button
                              type="button"
                              aria-label={`Remove ${tech.name}`}
                              onClick={() => toggleTech(tech.id)}
                              className="inline-flex items-center justify-center w-5 h-5 rounded-full text-muted-forest transition-colors hover:bg-error/10 hover:text-error"
                            >
                              <Icon name="x" className="w-3.5 h-3.5" strokeWidth={2} />
                            </button>
                          </span>
                        ))
                      ) : (
                        <p className="font-body text-[13px] leading-6 text-muted-forest">
                          Nothing loaded yet — pick technologies below and they will appear here.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* tech grid */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredTech.map((tech) => {
                      const active = configure.tech.includes(tech.id);
                      return (
                        <button
                          key={tech.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleTech(tech.id)}
                          className={
                            active
                              ? "group flex min-h-[72px] items-center gap-3.5 rounded-xl border border-primary/45 bg-primary/[0.10] ring-1 ring-primary/15 px-3.5 py-2.5 text-left transition-all duration-200 ease-out motion-safe:hover:-translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              : "group flex min-h-[82px] items-center gap-4 rounded-xl border border-deep-forest/10 bg-warm-white px-4 py-3 text-left transition-all duration-200 ease-out hover:border-deep-forest/25 hover:bg-[#FCFAF3] motion-safe:hover:-translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          }
                        >
                          <span
                            className={
                              active
                                ? "inline-flex h-10 w-10 items-center justify-center rounded-lg bg-warm-white shadow-[0_1px_2px_rgba(20,41,27,0.06)] shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-[1.03]"
                                : "inline-flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-low shrink-0 transition-transform duration-200 motion-safe:group-hover:scale-[1.03]"
                            }
                          >
                            <TechLogo id={tech.id} className="w-6 h-6" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-label text-[14px] font-semibold leading-tight text-deep-forest">
                              {tech.name}
                            </span>
                            <span className="mt-0.5 block font-body text-[12px] leading-4 text-muted-ink line-clamp-2">
                              {tech.desc}
                            </span>
                          </span>
                          <span
                            className={
                              active
                                ? "ml-auto inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#A3C962] text-deep-forest shrink-0 transition-all duration-200"
                                : "ml-auto inline-flex h-6 w-6 items-center justify-center rounded-full border border-deep-forest/15 text-muted-forest/50 shrink-0 transition-all duration-200 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                            }
                            aria-hidden="true"
                          >
                            <Icon name={active ? "check" : "plus"} className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </span>
                        </button>
                      );
                    })}
                    {filteredTech.length === 0 && (
                      <p className="col-span-full rounded-xl border border-dashed border-deep-forest/15 px-4 py-8 text-center font-body text-[13px] text-muted-ink">
                        Nothing matches “{query}”. Add it as a custom technology.
                      </p>
                    )}
                  </div>
                </div>
              </Panel>

              )}



              {activeStep === "scope" && (


              <Panel
                id="scope"
                step="02"
                title="Calibrate the build"
                caption="Sets the scope the generator aims for — difficulty, time and how the work is done."
                delay={120}
              >
                <div className="flex flex-col gap-7">
                  <div className="grid grid-cols-1 gap-7">
                    <SegmentedGroup
                      legend="Difficulty"
                      value={configure.difficulty}
                      options={DIFFICULTIES}
                      onChange={(value) => updateConfigure({ difficulty: value })}
                    />
                    <div className="flex flex-col gap-3">
                      <SegmentedGroup
                        legend="Available time"
                        value={configure.timeline}
                        options={TIMELINES}
                        columnsClassName="grid-cols-2 sm:grid-cols-4"
                        onChange={(value) =>
                          updateConfigure({
                            timeline: value,
                            ...(value === "Custom" && !configure.customWeeks ? { customWeeks: "4" } : {}),
                          })
                        }
                      />
                      {configure.timeline === "Custom" && (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-deep-forest/12 bg-[#FCFAF4] px-4 py-3">
                          <label
                            htmlFor="custom-weeks"
                            className="inline-flex items-center gap-2 font-label text-[12.5px] font-medium text-muted-forest"
                          >
                            <Icon name="clock-3" className="w-4 h-4 text-primary" strokeWidth={1.8} />
                            How many weeks do you have?
                          </label>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Decrease weeks"
                              onClick={() => nudgeCustomWeeks(-1)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-deep-forest/12 bg-warm-white text-deep-forest transition-colors hover:border-deep-forest/30 hover:bg-pale-sage/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              <Icon name="minus" className="w-3.5 h-3.5" strokeWidth={2.25} />
                            </button>
                            <input
                              id="custom-weeks"
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={configure.customWeeks}
                              onChange={(event) => setCustomWeeks(event.target.value)}
                              onBlur={commitCustomWeeks}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  commitCustomWeeks();
                                }
                              }}
                              aria-label="Custom number of weeks"
                              aria-invalid={configure.customWeeks !== "" && weeks === null ? true : undefined}
                              className="h-9 w-16 rounded-lg border border-deep-forest/12 bg-warm-white text-center font-label text-[14px] font-semibold text-deep-forest tabular-nums transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                            />
                            <button
                              type="button"
                              aria-label="Increase weeks"
                              onClick={() => nudgeCustomWeeks(1)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-deep-forest/12 bg-warm-white text-deep-forest transition-colors hover:border-deep-forest/30 hover:bg-pale-sage/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              <Icon name="plus" className="w-3.5 h-3.5" strokeWidth={2.25} />
                            </button>
                            <span className="ml-1 font-body text-[12.5px] text-muted-ink">weeks</span>
                          </div>
                          <span className="font-body text-[12px] leading-5 text-muted-forest/85">
                            {weeks !== null
                              ? `A ${weeks}-week blueprint will be generated.`
                              : `Enter a whole number between ${CUSTOM_WEEKS_MIN} and ${CUSTOM_WEEKS_MAX}.`}
                          </span>
                        </div>
                      )}
                    </div>
                    <SegmentedGroup
                      legend="Working format"
                      value={configure.format}
                      options={FORMATS.map((value) => ({ value }))}
                      onChange={(value) => updateConfigure({ format: value })}
                    />
                    <SegmentedGroup
                      legend="Your experience"
                      value={configure.experience}
                      options={EXPERIENCES.map((value) => ({ value, label: EXPERIENCE_LABEL[value] }))}
                      onChange={(value) => updateConfigure({ experience: value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-deep-forest/10">
                    <SelectField
                      label="Domain"
                      value={configure.domain}
                      options={DOMAINS}
                      onChange={(value) => updateConfigure({ domain: value })}
                      placeholder="Select a domain…"
                    />
                    <SelectField
                      label="Project shape"
                      value={configure.appType}
                      options={APP_TYPES}
                      onChange={(value) => updateConfigure({ appType: value })}
                      placeholder="Select a project shape…"
                    />
                  </div>

                  <div className="rounded-xl border border-deep-forest/10 bg-[#F3EFE4] px-5 py-4">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                      <span className="inline-flex items-center gap-2 font-label text-[12.5px] font-medium text-muted-forest">
                        <Icon name="activity" className="w-3.5 h-3.5 text-primary" strokeWidth={1.8} />
                        Resulting scope
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {[
                          { icon: configure.difficulty ? optionIcon(configure.difficulty) : "circle", text: configure.difficulty },
                          { icon: configure.timeline ? optionIcon(configure.timeline) : "circle", text: timeLabel },
                          { icon: configure.format ? optionIcon(configure.format) : "circle", text: configure.format },
                          { icon: "layout-grid", text: configure.domain },
                          { icon: "box", text: configure.appType },
                        ]
                          .filter((item) => Boolean(item.text))
                          .map((item) => (
                            <span key={item.text} className="inline-flex items-center gap-1.5 rounded-full border border-deep-forest/10 bg-warm-white/90 px-3 py-1.5 font-label text-[11px] text-deep-forest">
                              <Icon name={item.icon} className="w-3.5 h-3.5 text-muted-forest" strokeWidth={1.8} />
                              {item.text}
                            </span>
                          ))}
                        {![configure.difficulty, configure.timeline, configure.format, configure.domain, configure.appType].some(Boolean) && (
                          <span className="font-body text-[12px] text-muted-forest">
                            Choose the options above to see the scope.
                          </span>
                        )}
                      </div>
                      {weeks !== null ? (
                        <span className="ml-auto inline-flex items-center gap-2 font-label text-[11px] text-deep-forest">
                          <span className="font-display text-[18px] font-semibold leading-none tracking-[-0.02em] text-primary tabular-nums">{weeks}</span>
                          week blueprint
                        </span>
                      ) : (
                        <span className="ml-auto font-label text-[11px] text-muted-forest">
                          {configure.timeline === "Custom" ? "Enter custom weeks" : "Timeline not chosen"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Panel>

              )}



              {activeStep === "focus" && (


              <Panel
                id="focus"
                step="03"
                title="Focus areas"
                caption="Optional signals that tilt the ideas toward what you want to practise."
                delay={180}
              >
                <div className="flex flex-col gap-8">
                  <div>
                    <span className={LABEL}>Interests</span>
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {INTEREST_TOGGLES.map((interest) => (
                        <FocusTile
                          key={interest}
                          label={interest}
                          icon={INTEREST_ICONS[interest] ?? "sparkles"}
                          active={configure.interests.includes(interest)}
                          onClick={() => toggleList("interests", interest)}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className={LABEL}>Skills to practise</span>
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {LEARNING_TOGGLES.map((skill) => (
                        <FocusTile
                          key={skill}
                          label={skill}
                          icon={LEARNING_ICONS[skill] ?? "sparkles"}
                          active={configure.learning.includes(skill)}
                          onClick={() => toggleList("learning", skill)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </Panel>

              )}



              {activeStep === "brief" && (


              <Panel
                id="brief"
                step="04"
                title="How should the atelier write it?"
                caption="Choose automatic generation or shape the brief yourself — either path produces the same outputs."
                delay={240}
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {[
                    {
                      value: "automatic" as const,
                      label: "Automatic",
                      hint: "The atelier decides from this brief",
                      icon: "wand-2",
                    },
                    {
                      value: "customized" as const,
                      label: "Customised brief",
                      hint: "You write the constraints",
                      icon: "sliders-horizontal",
                    },
                  ].map((mode) => {
                    const active = configure.mode === mode.value;
                    return (
                      <button
                        key={mode.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateConfigure({ mode: mode.value })}
                        className={
                          active
                            ? "relative md:col-span-6 flex items-start gap-4 rounded-xl border border-primary/45 bg-primary/[0.10] p-5 text-left transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            : "relative md:col-span-6 flex items-start gap-4 rounded-xl border border-deep-forest/10 bg-[#FCFAF4] p-5 text-left transition-all duration-200 ease-out hover:border-deep-forest/25 hover:bg-warm-white motion-safe:hover:-translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        }
                      >
                        <span
                          className={
                            active
                              ? "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-deep-forest text-warm-white shrink-0"
                              : "inline-flex h-11 w-11 items-center justify-center rounded-xl bg-surface-container-low text-primary shrink-0"
                          }
                        >
                          <Icon name={mode.icon} className="w-5 h-5" strokeWidth={1.8} />
                        </span>
                        <span className="min-w-0 pr-8">
                          <span className="block font-label text-[15px] font-semibold text-deep-forest">{mode.label}</span>
                          <span className="mt-1.5 block font-body text-[13px] leading-5 text-muted-ink">
                            {mode.hint}
                          </span>
                        </span>
                        <span
                          className={
                            active
                              ? "absolute top-4 right-4 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#A3C962] text-deep-forest"
                              : "absolute top-4 right-4 inline-flex h-6 w-6 items-center justify-center rounded-full border border-deep-forest/20"
                          }
                          aria-hidden="true"
                        >
                          {active && <Icon name="check" className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </span>
                      </button>
                    );
                  })}

                  {configure.mode === "automatic" ? (
                    <div className="md:col-span-12 flex flex-col sm:flex-row sm:items-center gap-5 rounded-xl border border-deep-forest/10 bg-[#EFEADF]/55 p-5">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-warm-white text-primary shrink-0 shadow-[0_1px_2px_rgba(20,41,27,0.06)]">
                        <Icon name="sparkles" className="w-5 h-5" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-label text-[14px] font-semibold text-deep-forest">
                          The atelier writes the brief from your picks
                        </p>
                        <p className="font-body text-[13px] leading-6 text-muted-ink mt-1">
                          {briefSummary}. It returns three ranked ideas first.
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-deep-forest/12 bg-warm-white px-3 py-1.5 font-label text-[11px] text-muted-forest">
                        <Icon name="cpu" className="w-3.5 h-3.5" strokeWidth={2} />
                        {weeks !== null ? `${weeks} week plan` : "Timeline not chosen"}
                      </span>
                    </div>
                  ) : configure.mode === "customized" ? (
                    <div className="md:col-span-12 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className={LABEL}>Start from a template</span>
                        <button
                          type="button"
                          onClick={() => updateConfigure({ custom: EMPTY_BRIEF })}
                          className="font-label text-[11px] text-muted-forest underline-offset-4 transition-colors hover:text-deep-forest hover:underline"
                        >
                          Clear fields
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {BRIEF_PRESETS.map((preset) => {
                          const active = activePreset === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => updateConfigure({ custom: preset.values })}
                              className={
                                active
                                  ? "relative rounded-xl border border-primary/45 bg-primary/[0.10] p-4 text-left transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                  : "relative rounded-xl border border-deep-forest/10 bg-[#FCFAF4] p-4 text-left transition-all duration-200 ease-out hover:border-deep-forest/25 hover:bg-warm-white motion-safe:hover:-translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              }
                            >
                              <span className="flex items-center gap-3">
                                <span
                                  className={
                                    active
                                      ? "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-deep-forest text-warm-white shrink-0"
                                      : "inline-flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-low text-primary shrink-0"
                                  }
                                >
                                  <Icon name={preset.icon} className="w-4 h-4" strokeWidth={1.8} />
                                </span>
                                <span className="font-label text-[13px] font-semibold text-deep-forest">
                                  {preset.name}
                                </span>
                                {active && (
                                  <span className="ml-auto inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#A3C962] text-deep-forest shrink-0">
                                    <Icon name="check" className="w-3 h-3" strokeWidth={2.75} />
                                  </span>
                                )}
                              </span>
                              <span className="mt-2 block font-body text-[12px] leading-5 text-muted-ink">
                                {preset.note}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                        {FIELD_META.map((field) => (
                          <FieldTile
                            key={field.key}
                            field={field}
                            value={configure.custom[field.key]}
                            onChange={(next) =>
                              updateConfigure({
                                custom: { ...configure.custom, [field.key]: next },
                              })
                            }
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="md:col-span-12 flex items-center gap-3 rounded-xl border border-dashed border-deep-forest/15 bg-[#FCFAF4]/60 px-5 py-4">
                      <Icon name="arrow-up" className="w-4 h-4 shrink-0 text-primary" strokeWidth={2} />
                      <p className="font-body text-[13px] leading-6 text-muted-ink">
                        Pick one of the two ways above to continue — the atelier can decide from your
                        brief, or you can write the constraints yourself.
                      </p>
                    </div>
                  )}
                </div>
              </Panel>
              )}

              {/* STEP NAVIGATION */}
              <div className="flex items-center justify-between gap-3 border-t border-deep-forest/12 pt-4">
                <button
                  type="button"
                  onClick={() => prevStep && setActiveStep(prevStep.id)}
                  disabled={!prevStep}
                  className="group inline-flex items-center gap-2.5 rounded-lg py-1 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-deep-forest/15 text-deep-forest transition-colors duration-200 group-hover:border-deep-forest/35 group-hover:bg-warm-white">
                    <Icon name="arrow-left" className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                  <span className="hidden sm:block">
                    <span className="block font-body text-[10.5px] text-muted-forest">Back</span>
                    <span className="block font-label text-[12px] font-semibold text-deep-forest">
                      {prevStep?.title ?? "Start"}
                    </span>
                  </span>
                </button>

                <div className="flex items-center gap-1.5">
                  {STEPS.map((step) => {
                    const isCurrent = step.id === activeStep;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => setActiveStep(step.id)}
                        aria-label={step.title}
                        aria-current={isCurrent ? "step" : undefined}
                        className={
                          "h-1.5 rounded-full transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary " +
                          (isCurrent
                            ? "w-6 bg-deep-forest"
                            : "w-1.5 bg-deep-forest/20 hover:bg-deep-forest/45")
                        }
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => nextStep && setActiveStep(nextStep.id)}
                  disabled={!nextStep}
                  className="group inline-flex items-center gap-2.5 rounded-lg py-1 text-right transition-opacity disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="hidden sm:block">
                    <span className="block font-body text-[10.5px] text-muted-forest">Next</span>
                    <span className="block font-label text-[12px] font-semibold text-deep-forest">
                      {nextStep?.title ?? "Done"}
                    </span>
                  </span>
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-deep-forest text-warm-white transition-transform duration-200 group-hover:translate-x-0.5">
                    <Icon name="arrow-right" className="w-3.5 h-3.5" strokeWidth={2} />
                  </span>
                </button>
              </div>
            </div>

            {/* RIGHT — brief spec */}
            <aside className="self-start lg:sticky lg:top-[88px]">
              <div className="flex flex-col rounded-xl border border-deep-forest/12 bg-warm-white p-5 shadow-[0_24px_60px_-52px_rgba(20,41,27,0.5)]">
                <div className="flex items-start justify-between gap-4 border-b border-deep-forest/10 pb-4">
                  <div>
                    <h2 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.01em] text-deep-forest">
                      Your blueprint
                    </h2>
                    <p className="mt-1 font-body text-[12.5px] text-muted-ink">
                      {selectedTech.length} technologies ·{" "}
                      {weeks !== null ? `${weeks}-week plan` : "timeline not set"}
                    </p>
                  </div>
                  <span className="font-label text-[12px] tabular-nums text-muted-forest">
                    {STEPS.findIndex((step) => step.id === activeStep) + 1} / {STEPS.length}
                  </span>
                </div>

                <div className="border-b border-deep-forest/10 py-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedTech.length > 0 ? (
                      selectedTech.map((tech) => (
                        <span
                          key={tech.id}
                          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-deep-forest/12 bg-pale-sage/60 px-2.5 font-label text-[11px] text-deep-forest"
                          title={tech.name}
                        >
                          <TechLogo id={tech.id} className="w-3.5 h-3.5" />
                          {tech.name}
                        </span>
                      ))
                    ) : (
                      <span className="font-body text-[13px] text-muted-forest">No technologies selected yet</span>
                    )}
                  </div>
                </div>

                <dl className="divide-y divide-deep-forest/8">
                  {[
                    { label: "Time", value: timeLabel },
                    { label: "Difficulty", value: configure.difficulty },
                    { label: "Format", value: configure.format.replace("Team (2–4)", "Team 2–4") },
                    { label: "Domain", value: configure.domain },
                    { label: "Shape", value: configure.appType },
                  ].map((row) => (
                    <div key={row.label} className="flex items-baseline justify-between gap-4 py-2.5">
                      <dt className="font-body text-[12.5px] text-muted-forest">{row.label}</dt>
                      <dd
                        className={
                          "max-w-[62%] text-right font-body text-[13px] leading-5 " +
                          (row.value ? "text-deep-forest" : "text-muted-forest/70")
                        }
                      >
                        {row.value || "Not set"}
                      </dd>
                    </div>
                  ))}
                </dl>

                <p className="flex items-center gap-2 border-t border-deep-forest/10 pt-3 font-label text-[11px] text-muted-forest">
                  <Icon name="cpu" className="w-3.5 h-3.5 text-primary" strokeWidth={2} />
                  NVIDIA Nemotron{weeks !== null ? ` · ${weeks}-week plan` : ""}
                </p>

                {stream.status === "error" && (
                  <p className="mt-4 flex items-start gap-space-2 rounded-lg border border-error/20 bg-error-container/60 px-3.5 py-2.5 font-body text-[13px] leading-5 text-on-error-container">
                    <Icon name="alert-circle" className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
                    {stream.error}
                  </p>
                )}

                {generated && stream.status === "done" && (
                  <p className="mt-4 flex items-center gap-2 rounded-lg border border-primary/20 bg-pale-sage/60 px-3.5 py-2.5 font-label text-[12px] font-semibold text-deep-forest">
                    <Icon name="check-circle-2" className="w-4 h-4 text-primary" strokeWidth={2} />
                    Three ideas are ready.
                  </p>
                )}

                {stream.status === "streaming" ? (
                  <div className="mt-4 rounded-xl border border-deep-forest/12 bg-pale-sage/35 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-label text-[12.5px] font-semibold text-deep-forest">
                        <Icon name="loader-2" className="w-4 h-4 animate-spin text-primary" strokeWidth={2} />
                        {stream.phaseLabel || "Composing the brief"}
                      </span>
                      <button
                        type="button"
                        onClick={cancelGenerate}
                        className="font-label text-[11px] text-muted-forest underline-offset-4 transition-colors hover:text-deep-forest hover:underline"
                      >
                        Cancel
                      </button>
                    </div>

                    {/* Overall AI progress — driven by real `progress` events from the stream */}
                    <div className="mt-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-forest">
                          AI response
                        </span>
                        <span className="font-label text-[12px] font-semibold tabular-nums text-deep-forest">
                          {stream.progress}%
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-deep-forest/10"
                        role="progressbar"
                        aria-label="AI response progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={stream.progress}
                      >
                        <div
                          className="h-full rounded-full transition-[width] duration-300 ease-out"
                          style={{ width: `${stream.progress}%`, backgroundColor: LIME }}
                        />
                      </div>
                      <p className="mt-1.5 font-body text-[11px] leading-4 text-muted-forest tabular-nums">
                        {formatChars(stream.reasoningChars)} chars reasoned · {formatChars(stream.contentChars)} chars written
                      </p>
                    </div>

                    <ul className="mt-4 space-y-3">
                      {[0, 1, 2].map((index) => {
                        const state = stream.slots[index];
                        const pct =
                          state === "ready"
                            ? 100
                            : state === "composing"
                              ? Math.max(12, Math.min(94, stream.progress))
                              : 0;
                        return (
                          <li key={index}>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="inline-flex items-baseline gap-2 font-body text-[12.5px] text-deep-forest">
                                <span className="font-label text-[10px] tabular-nums text-muted-forest">
                                  0{index + 1}
                                </span>
                                Idea {index + 1}
                              </span>
                              <span className="font-label text-[11px] font-semibold tabular-nums text-deep-forest">
                                {pct}%
                              </span>
                            </div>
                            <div
                              className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-deep-forest/10"
                              role="progressbar"
                              aria-label={`Idea ${index + 1} progress`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={pct}
                            >
                              <div
                                className="h-full rounded-full transition-[width] duration-500 ease-out"
                                style={{ width: `${pct}%`, backgroundColor: LIME }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  <>
                    {!ready && (
                      <div className="mt-4 rounded-xl border border-deep-forest/10 bg-pale-sage/30 px-3.5 py-3">
                        <p className="font-label text-[11.5px] font-semibold text-deep-forest">
                          Before you generate
                        </p>
                        <p className="mt-1 font-body text-[12px] leading-5 text-muted-ink">
                          Still to choose: {missing.join(", ")}.
                        </p>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={runGenerate}
                      disabled={streamBusy || !ready}
                      className="group relative mt-4 flex w-full items-center justify-between gap-3 overflow-hidden rounded-xl bg-[#A3C962] px-4 py-3 text-left text-deep-forest transition-all duration-200 hover:bg-[#B2D377] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-[#A3C962] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
                    >
                      <span className="relative z-10 min-w-0">
                        <span className="block font-label text-[10px] font-semibold uppercase tracking-[0.18em] text-deep-forest/60">
                          Generate
                        </span>
                        <span className="mt-0.5 block font-display text-[16px] font-semibold leading-tight">
                          Synthesise three ideas
                        </span>
                      </span>
                      <span className="relative z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-deep-forest text-warm-white transition-transform duration-200 group-hover:translate-x-0.5">
                        <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2.25} />
                      </span>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full border border-deep-forest/10"
                      />
                    </button>
                  </>
                )}

                {generated && stream.status !== "streaming" && (
                  <a
                    href={PAGE_HASH.ideas}
                    onClick={(event) => onHashLink(event, navigate, "ideas")}
                    className="mt-2.5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-deep-forest/20 font-label text-[13px] font-semibold text-deep-forest transition-all duration-200 hover:border-deep-forest/35 hover:bg-warm-white/70"
                  >
                    Open your three ideas
                    <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2.25} />
                  </a>
                )}

                <p className="mt-3 font-body text-[11px] leading-5 text-muted-forest">
                  Stored in this tab only. Generation sends the brief to the local API and NVIDIA Nemotron.
                </p>
              </div>
            </aside>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
