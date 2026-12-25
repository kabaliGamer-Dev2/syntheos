import {
  siDocker,
  siExpress,
  siFastapi,
  siFlutter,
  siGithub,
  siNextdotjs,
  siNodedotjs,
  siNvidia,
  siPostgresql,
  siPytorch,
  siPython,
  siReact,
  siScikitlearn,
  siSqlite,
  siSupabase,
  siTailwindcss,
  siTypescript,
  siVite,
} from "simple-icons";
import { Icon } from "@/components/Icon";
import { ArrowFillButton } from "@/components/ArrowFillButton";
import { PAGE_HASH, onHashLink, useRoute } from "@/app/routes";

/**
 * Landing page v7 — light botanical gradient (cream → lime), one unified
 * "journey" section, and a side-feeding stack marquee with real brand marks.
 */

interface BrandIcon {
  title: string;
  hex: string;
  path: string;
}

interface Tech {
  name: string;
  icon: BrandIcon | null;
  fallback?: string;
  fallbackColor?: string;
  /** Explicit brand colour when the simple-icons mark is reused or missing. */
  color?: string;
}

const TECH: Tech[] = [
  { name: "Python", icon: siPython },
  { name: "TypeScript", icon: siTypescript },
  { name: "React", icon: siReact },
  { name: "Next.js", icon: siNextdotjs },
  { name: "FastAPI", icon: siFastapi },
  { name: "Node.js", icon: siNodedotjs },
  { name: "PostgreSQL", icon: siPostgresql },
  { name: "SQLite", icon: siSqlite },
  { name: "PyTorch", icon: siPytorch },
  { name: "scikit-learn", icon: siScikitlearn },
  // React Native ships the React mark; AWS has no simple-icons glyph.
  { name: "React Native", icon: siReact, color: "#61DAFB" },
  { name: "Flutter", icon: siFlutter },
  { name: "AWS", icon: null, fallback: "cloud", fallbackColor: "#FF9900" },
  { name: "Docker", icon: siDocker },
  { name: "Git & GitHub", icon: siGithub },
  { name: "Tailwind CSS", icon: siTailwindcss },
];

/** One unified journey: each step produces exactly one outcome. */
const JOURNEY = [
  {
    step: "01",
    move: "Discover",
    icon: "sparkles",
    title: "Three ranked project ideas",
    note: "Scored against your interests and stack",
  },
  {
    step: "02",
    move: "Compare",
    icon: "layers",
    title: "One technical deep dive",
    note: "Architecture, features and roadmap",
  },
  {
    step: "03",
    move: "Ship",
    icon: "file-code-2",
    title: "Five blueprints + AGENTS.md",
    note: "Own the specs, hand the build to an agent",
  },
];

/** Creamy white → botanical lime, the vertical gradient the sketch asks for. */
const PAGE_GRADIENT =
  "linear-gradient(180deg, #F5F3ED 0%, #F1EEE6 22%, #E5E9DF 46%, #CFDDB5 68%, #A3C962 100%)";

const LIME = "#A3C962";

/** About chapter: continues the page gradient (lime → cream) before the dark footer. */
const ABOUT_GRADIENT =
  "linear-gradient(180deg, #A3C962 0%, #CBDBB2 20%, #E8EDDC 48%, #F5F3ED 78%, #F5F3ED 100%)";

const ABOUT_STACK: { name: string; icon: BrandIcon }[] = [
  { name: "React 19", icon: siReact },
  { name: "TypeScript", icon: siTypescript },
  { name: "Vite 6", icon: siVite },
  { name: "Express", icon: siExpress },
  { name: "Node.js", icon: siNodedotjs },
  { name: "Supabase", icon: siSupabase },
  { name: "NVIDIA", icon: siNvidia },
  { name: "Tailwind", icon: siTailwindcss },
];

function BrandMark({ icon, color }: { icon: BrandIcon; color?: string }) {
  return (
    <svg role="img" aria-label={icon.title} viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
      <path d={icon.path} fill={color ?? `#${icon.hex}`} />
    </svg>
  );
}

/** Side-feeding marquee: one direction, brand logos, pauses on hover. */
function StackFeed() {
  return (
    <div id="stack" className="scroll-mt-24">
      <div className="w-full max-w-[1360px] mx-auto px-space-4 sm:px-space-8 lg:px-space-12">
        <div className="flex flex-wrap items-baseline justify-between gap-x-space-4 gap-y-space-1 pb-space-2">
          <span className="font-label text-[11px] uppercase tracking-[0.16em] text-muted-forest">
            Supported stack
          </span>
          <span className="font-body text-[12px] text-muted-forest/80">
            {TECH.length} technologies · hover to pause
          </span>
        </div>

        <div
          className="stack-feed py-space-3"
          aria-label="Technology stack, continuously scrolling"
          tabIndex={0}
        >
          <div className="stack-feed__track">
            {[0, 1].map((pass) => (
              <div key={pass} className="flex items-center gap-space-3" aria-hidden={pass === 1}>
                {TECH.map((tech) => (
                  <span
                    key={`${pass}-${tech.name}`}
                    className="inline-flex items-center gap-space-2 px-space-4 py-space-2 rounded-md border border-deep-forest/15 bg-warm-white/40 text-deep-forest font-label text-label-md whitespace-nowrap"
                  >
                    {tech.icon ? (
                      <BrandMark icon={tech.icon} color={tech.color} />
                    ) : (
                      <span style={{ color: tech.fallbackColor }}>
                        <Icon name={tech.fallback ?? "cloud"} className="w-4 h-4" />
                      </span>
                    )}
                    {tech.name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { navigate } = useRoute();

  return (
    <main id="main-content" tabIndex={-1} className="w-full flex flex-col focus:outline-none">
      <section
        id="hero"
        className="relative min-h-screen flex flex-col text-on-surface"
        style={{ background: PAGE_GRADIENT }}
      >
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(820px 420px at 50% 4%, rgba(245,243,237,0.85), transparent 62%)",
          }}
        />

        <div className="relative flex-1 w-full max-w-[1120px] mx-auto px-space-4 sm:px-space-8 pt-24 sm:pt-28 pb-space-6 flex flex-col">
          {/* Centred statement */}
          <div className="flex flex-col items-center text-center gap-space-4 pt-space-2 sm:pt-space-4">
            <h1
              className="hero-stage"
              aria-label="Your next big idea deserves a better blueprint."
            >
              <span className="hero-stage__lead" aria-hidden="true">
                Your Next Big Idea
              </span>
              <span className="hero-stage__line" aria-hidden="true">
                <span className="hero-stage__soft">deserves a</span>
                <span className="hero-stage__emph">
                  Better Blueprint<span className="hero-stage__dot">.</span>
                  <svg
                    className="hero-stage__swash"
                    viewBox="0 0 600 30"
                    preserveAspectRatio="none"
                    focusable="false"
                  >
                    <path d="M6 20 C 104 4, 208 27, 312 14 C 404 3, 502 24, 594 10" />
                    <path d="M58 26 C 158 16, 268 29, 368 21 C 448 15, 528 24, 566 19" />
                  </svg>
                </span>
              </span>
            </h1>

            <p className="font-body text-body-md sm:text-body-lg text-muted-ink max-w-2xl leading-relaxed text-pretty">
              Transform your technologies, interests and available time into meaningful project
              ideas, technical architecture and actionable development blueprints.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-space-3 pt-space-2">
              <a
                href={PAGE_HASH.configure}
                onClick={(event) => onHashLink(event, navigate, "configure")}
                className="group inline-flex items-center gap-space-3 rounded-lg bg-deep-forest pl-space-6 pr-space-2 py-space-2 font-label text-label-lg font-semibold text-warm-white shadow-[0_14px_30px_-16px_rgba(20,41,27,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFECE4]"
              >
                <span className="py-space-1">Start Building</span>
                <span
                  className="inline-flex items-center justify-center w-8 h-8 rounded-md text-deep-forest transition-transform duration-200 group-hover:translate-x-0.5"
                  style={{ backgroundColor: LIME }}
                >
                  <Icon name="arrow-right" className="w-4 h-4" strokeWidth={2.25} />
                </span>
              </a>

              <a
                href="#process"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById("process")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="group inline-flex items-center gap-space-3 rounded-lg border border-deep-forest/30 bg-warm-white/45 pl-space-6 pr-space-2 py-space-2 font-label text-label-lg font-medium text-deep-forest backdrop-blur-[1px] transition-all duration-200 hover:border-deep-forest/55 hover:bg-warm-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFECE4]"
              >
                <span className="py-space-1">Explore the Process</span>
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-deep-forest/25 transition-transform duration-200 group-hover:translate-y-0.5">
                  <Icon name="arrow-down" className="w-4 h-4" strokeWidth={2.25} />
                </span>
              </a>
            </div>
          </div>

          {/* One journey section: big travel numerals, icon medallion, outcome */}
          <div id="process" className="mt-space-6 w-full scroll-mt-24">
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-space-8 sm:gap-space-6">
              {JOURNEY.map((item, index) => (
                <li key={item.step} className="relative flex flex-col items-center text-center px-space-2">
                  <span className="font-display font-semibold leading-none tabular-nums select-none text-[clamp(3.25rem,4.8vw,4.5rem)] tracking-[-0.03em] text-deep-forest/20">
                    {item.step}
                  </span>

                  <span className="relative -mt-7 inline-flex items-center justify-center w-14 h-14 rounded-full border border-deep-forest/20 bg-warm-white/85 text-primary shadow-sm">
                    <Icon name={item.icon} className="w-6 h-6" strokeWidth={1.75} />
                  </span>

                  <span className="font-label text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-forest mt-space-3">
                    {item.move}
                  </span>

                  <span className="font-title text-headline-sm text-deep-forest leading-tight mt-space-1">
                    {item.title}
                  </span>
                  <span className="font-body text-body-sm text-muted-ink block mt-space-1 max-w-[34ch]">
                    {item.note}
                  </span>

                  {index < JOURNEY.length - 1 && (
                    <span className="hidden sm:flex absolute top-5 -right-4 items-center gap-1 text-deep-forest/25">
                      <span className="h-px w-3 bg-current" aria-hidden="true" />
                      <Icon name="arrow-right" className="w-4 h-4" />
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <StackFeed />
      </section>

      {/* ── About chapter: gradient continuation, icon-led stack ───────── */}
      <section
        id="about"
        className="relative scroll-mt-20 overflow-hidden"
        style={{ background: ABOUT_GRADIENT }}
      >
        <div className="relative w-full max-w-[1120px] mx-auto px-space-4 sm:px-space-8 pt-space-16 sm:pt-space-20 pb-space-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-8 lg:gap-space-12">
            {/* Statement + honest explanation */}
            <div className="lg:col-span-6">
              <h2 className="font-display font-semibold text-[clamp(1.9rem,2.7vw,2.8rem)] leading-[1.1] tracking-[-0.025em] text-deep-forest text-balance">
                One brief in.
                <br />
                <span style={{ color: "#2F5124" }}>A buildable blueprint out.</span>
              </h2>

              <p className="font-body text-body-md text-muted-ink leading-[1.75] mt-space-6 max-w-prose text-pretty">
                SYNTH EOS is an AI capstone-project advisor. Tell it your interests, skills,
                difficulty and the weeks you actually have, and it returns three ranked project
                ideas with an explainable fit — the matched interests and skills are named, not
                just a score. Pick one and it writes the week-by-week roadmap, a research dossier
                and a downloadable document pack with an AGENTS.md handoff for coding agents.
              </p>

              <p className="font-body text-body-sm text-muted-forest leading-[1.75] mt-space-4 max-w-prose text-pretty">
                The product never shows a dead demo: if the model provider is unreachable, a
                deterministic template engine answers and the response is labelled honestly as a
                fallback. Your brief, research and generated documents stay in this browser
                session, so a reload does not lose them.
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-space-2 mt-space-8">
                {[
                  "Three ranked ideas",
                  "Explainable fit",
                  "One technical deep dive",
                  "Five blueprints + AGENTS.md",
                  "Research dossier",
                  "AGENTS.md agent handoff",
                  "Honest fallback",
                  "Survives a page reload",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex h-10 items-center gap-space-2 rounded-lg border border-deep-forest/12 bg-warm-white/55 px-space-3 font-body text-[12.5px] text-deep-forest/85"
                  >
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 shrink-0">
                      <Icon name="check" className="w-3 h-3 text-primary" strokeWidth={2.75} />
                    </span>
                    <span className="truncate">{item}</span>
                  </li>
                ))}
              </ul>

              {/* Blueprint-cut CTA: chamfered corners + tracked mono label + lime rail */}
              <a
                href={PAGE_HASH.configure}
                onClick={(event) => onHashLink(event, navigate, "configure")}
                className="group relative mt-space-8 inline-flex h-12 shrink-0 items-stretch overflow-hidden bg-deep-forest text-warm-white transition-colors duration-300 hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-forest focus-visible:ring-offset-2 focus-visible:ring-offset-[#E8EDDC]"
                style={{
                  clipPath:
                    "polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))",
                }}
              >
                <span
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(163,201,98,0.22), rgba(163,201,98,0) 60%)",
                  }}
                  aria-hidden="true"
                />
                <span className="relative flex items-center pl-space-6 pr-space-4">
                  <span className="font-label text-[12px] font-semibold uppercase tracking-[0.18em] transition-[letter-spacing] duration-300 group-hover:tracking-[0.24em]">
                    Open the Studio
                  </span>
                </span>
                <span
                  className="relative flex w-12 items-center justify-center border-l border-warm-white/15 text-deep-forest"
                  style={{ backgroundColor: LIME }}
                >
                  <Icon
                    name="arrow-right"
                    className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    strokeWidth={2.25}
                  />
                </span>
              </a>
            </div>

            {/* Output index + icon-led stack */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-deep-forest/15 bg-warm-white/70 p-space-6 shadow-[0_28px_70px_-58px_rgba(20,41,27,0.6)]">
                <span className="font-label text-label-sm uppercase tracking-[0.14em] text-muted-forest">
                  What you get
                </span>
                <ul className="mt-space-4 divide-y divide-deep-forest/10">
                  {[
                    { number: "03", label: "Ranked project ideas", note: "Scored with an explainable fit" },
                    { number: "01", label: "Technical deep dive", note: "Architecture, features, roadmap" },
                    { number: "5+1", label: "Blueprints", note: "Five documents + AGENTS.md handoff" },
                  ].map((row) => (
                    <li key={row.label} className="flex items-start gap-space-4 py-space-4 first:pt-0 last:pb-0">
                      <span
                        className="font-display font-semibold text-headline-sm leading-none tabular-nums shrink-0 text-primary"
                      >
                        {row.number}
                      </span>
                      <span className="min-w-0">
                        <span className="font-title text-title-md text-deep-forest block">{row.label}</span>
                        <span className="font-body text-body-sm text-muted-ink block mt-space-1">
                          {row.note}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-space-8">
                <div className="flex flex-wrap items-center justify-between gap-space-3 pb-space-3 border-b border-deep-forest/15">
                  <span className="inline-flex items-center gap-space-2 font-label text-label-sm uppercase tracking-[0.14em] text-muted-forest">
                    <Icon name="layers" className="w-3.5 h-3.5" strokeWidth={2} />
                    Built with
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-deep-forest/12 bg-warm-white/60 px-space-3 py-1 font-label text-[11px] text-muted-forest">
                    <Icon name="cpu" className="w-3 h-3" strokeWidth={2} />
                    NVIDIA Nemotron
                  </span>
                </div>

                <ul className="mt-space-4 grid grid-cols-2 sm:grid-cols-4 gap-space-2">
                  {ABOUT_STACK.map((tech) => (
                    <li
                      key={tech.name}
                      className="flex h-10 items-center justify-center gap-space-2 rounded-xl border border-deep-forest/15 bg-warm-white/60 px-space-2 transition-colors hover:bg-warm-white"
                    >
                      <BrandMark icon={tech.icon} />
                      <span className="font-label text-[12px] text-deep-forest whitespace-nowrap">
                        {tech.name}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="font-body text-body-sm text-muted-forest mt-space-4 leading-relaxed max-w-prose">
                  React 19 and Vite render the atelier; Express and Node serve generation,
                  research and document routes. NVIDIA Nemotron is the only model provider, with a
                  deterministic fallback when it is unreachable. Work is kept in the browser session.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer — closing chapter ─────────────────────────────────── */}
      <footer
        className="relative overflow-hidden border-t border-muted-forest/40 text-on-deep-forest"
        style={{
          background:
            "linear-gradient(180deg, #446B36 0%, #2C4E2B 26%, #1A3523 58%, #102317 100%)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(760px 340px at 78% 0%, rgba(163,201,98,0.26), transparent 62%), radial-gradient(520px 260px at 4% 88%, rgba(245,243,237,0.05), transparent 60%)",
          }}
        />

        <div className="relative w-full max-w-[1120px] mx-auto px-space-4 sm:px-space-8 pt-space-16 pb-space-8">
          {/* Closing statement + action */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-6 lg:gap-space-8 items-end">
            <div className="lg:col-span-8">
              <h2 className="font-display font-semibold text-[clamp(1.55rem,2.4vw,2rem)] leading-[1.15] tracking-[-0.02em] text-warm-white text-balance">
                Turn one brief into a buildable blueprint.
              </h2>
              <p className="font-body text-body-sm text-pale-sage/75 max-w-lg mt-space-3 leading-relaxed">
                Start with your stack, difficulty and timeline. The atelier ranks the ideas, writes
                the deep dive and generates the documents.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <ArrowFillButton
                btnText="Open the Studio"
                href={PAGE_HASH.configure}
                onClick={(event) => onHashLink(event, navigate, "configure")}
                bgColor="#F5F3ED"
                textColor="#14291B"
                fillBgColor="#A3C962"
                fillTextColor="#14291B"
                hoverFillBgColor="#A3C962"
                hoverFillTextColor="#14291B"
                arrowColor="#14291B"
                className="afb--lg shrink-0"
              />
            </div>
          </div>

          <div className="mt-space-12 border-t border-muted-forest/45" aria-hidden="true" />

          {/* Brand + navigation columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-space-8 pt-space-8">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-space-3">
                <span className="w-10 h-10 rounded-full bg-warm-white ring-1 ring-warm-white/40 flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src="/brand/syntheos-icon.png"
                    alt="SYNTH EOS logo"
                    width={40}
                    height={40}
                    draggable={false}
                    className="w-full h-full select-none object-contain scale-[1.12]"
                  />
                </span>
                <span className="flex flex-col">
                  <span className="font-title text-title-md font-semibold tracking-[0.1em] text-warm-white leading-none">
                    SYNTH EOS
                  </span>
                  <span className="font-label text-label-sm text-soft-sage mt-space-1">
                    Botanical Intelligence Atelier
                  </span>
                </span>
              </div>
              <p className="font-body text-body-sm text-pale-sage/75 max-w-[34ch] mt-space-4 leading-relaxed">
                A short brief in, ranked ideas and a blueprint set out — for capstone engineers who
                want a direction they can defend.
              </p>
              <span className="inline-flex items-center gap-space-2 mt-space-4 font-label text-label-sm text-soft-sage/85">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: LIME }} aria-hidden="true" />
                Spec 3.1 · Local-first · Session-scoped
              </span>
            </div>

            <div className="lg:col-span-2">
              <span className="font-label text-[11px] uppercase tracking-[0.16em] text-soft-sage">
                Explore
              </span>
              <ul className="mt-space-4 space-y-space-3 font-body text-[13px]">
                {[
                  { label: "Overview", id: "hero" },
                  { label: "Process", id: "process" },
                  { label: "Stack", id: "stack" },
                  { label: "About", id: "about" },
                ].map((link) => (
                  <li key={link.id}>
                    <a
                      href={`#${link.id}`}
                      className="text-pale-sage/85 underline-offset-4 hover:text-warm-white hover:underline transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2">
              <span className="font-label text-[11px] uppercase tracking-[0.16em] text-soft-sage">
                The atelier
              </span>
              <ul className="mt-space-4 space-y-space-3 font-body text-[13px]">
                {[
                  { label: "Configure a brief", page: "configure" as const },
                  { label: "Three ideas", page: "ideas" as const },
                  { label: "Deep dive", page: "deep-dive" as const },
                  { label: "Documents", page: "documents" as const },
                ].map((link) => (
                  <li key={link.label}>
                    <a
                      href={PAGE_HASH[link.page]}
                      onClick={(event) => onHashLink(event, navigate, link.page)}
                      className="text-pale-sage/85 underline-offset-4 hover:text-warm-white hover:underline transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3">
              <span className="font-label text-[11px] uppercase tracking-[0.16em] text-soft-sage">
                Built with
              </span>
              <ul className="mt-space-4 flex flex-wrap gap-1.5">
                {ABOUT_STACK.map((tech) => (
                  <li
                    key={tech.name}
                    className="inline-flex items-center gap-1.5 rounded-md border border-muted-forest/50 bg-primary/20 px-space-2 py-1 font-label text-[11px] text-pale-sage/85"
                  >
                    <BrandMark icon={tech.icon} />
                    {tech.name}
                  </li>
                ))}
              </ul>
              <a
                href="#hero"
                className="mt-space-4 inline-flex items-center gap-space-2 font-label text-[12px] text-soft-sage hover:text-warm-white transition-colors"
              >
                <span className="rotate-180">
                  <Icon name="arrow-down" className="w-3.5 h-3.5" strokeWidth={2} />
                </span>
                Back to top
              </a>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-space-8 pt-space-4 border-t border-muted-forest/45 flex flex-col gap-space-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-label text-[12px] text-soft-sage/85">
              © 2026 SYNTH EOS. All rights reserved.
            </span>
            <div className="flex flex-wrap items-center gap-x-space-4 gap-y-space-1 font-label text-[12px] text-soft-sage/85">
              <span>Botanical Intelligence Atelier</span>
              <span aria-hidden="true">·</span>
              <span>Built for capstone engineers</span>
              <span aria-hidden="true">·</span>
              <span>Spec 3.1</span>
            </div>
          </div>
        </div>
      </footer>

    </main>
  );
}
