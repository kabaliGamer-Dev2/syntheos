import { useEffect, useState } from "react";
import { ArrowFillButton } from "@/components/ArrowFillButton";
import { PAGE_HASH, onHashLink, type PageId } from "@/app/routes";
import { useAutoHideHeader } from "@/app/useAutoHideHeader";

type NavSection = "hero" | "process" | "stack" | "about";

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: "hero", label: "Overview" },
  { id: "process", label: "Process" },
  { id: "stack", label: "Stack" },
  { id: "about", label: "About" },
];

/**
 * Landing header: transparent, full-bleed navigation layered over the hero.
 * Nav items carry hover and active states (lime marker + ink change) and are
 * kept in sync with the visible section through a scroll-spy.
 */
export function MarketingHeader({ navigate }: { navigate: (page: PageId) => void }) {
  const [active, setActive] = useState<NavSection>("hero");
  const hidden = useAutoHideHeader();

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (node): node is HTMLElement => node !== null,
    );
    if (sections.length === 0 || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id as NavSection);
        }
      },
      { rootMargin: "-12% 0px -78% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const goTo = (event: React.MouseEvent<HTMLAnchorElement>, id: NavSection) => {
    event.preventDefault();
    setActive(id);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <header
      className={
        "fixed inset-x-0 top-0 z-50 bg-transparent transition-transform duration-300 ease-out motion-reduce:transition-none " +
        (hidden ? "-translate-y-full" : "translate-y-0")
      }
    >
      <div className="w-full mx-auto max-w-[1120px] px-space-4 sm:px-space-8 py-space-2 sm:py-space-3 flex items-center justify-between gap-space-4">
        <a
          href="#hero"
          onClick={(event) => goTo(event, "hero")}
          className="flex shrink-0 items-center gap-space-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <img
            src="/brand/syntheos-icon.png"
            alt="SYNTH EOS logo"
            width={40}
            height={40}
            draggable={false}
            className="w-10 h-10 shrink-0 select-none object-contain"
          />
          <span className="flex flex-col whitespace-nowrap">
            <span className="font-title text-[15px] leading-none font-semibold tracking-[0.08em] text-deep-forest">
              SYNTH EOS
            </span>
            <span className="hidden sm:inline font-label text-[11px] leading-none text-muted-forest mt-space-1">
              Botanical Intelligence Atelier
            </span>
          </span>
        </a>

        <nav
          aria-label="Landing navigation"
          className="flex items-center gap-space-1 sm:gap-space-2 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isActive ? "true" : undefined}
                onClick={(event) => goTo(event, item.id)}
                className={
                  isActive
                    ? "inline-flex items-center gap-1.5 px-space-2 py-1 rounded-full bg-warm-white/70 text-[13px] font-label font-semibold text-deep-forest shrink-0 transition-colors"
                    : "inline-flex items-center gap-1.5 px-space-2 py-1 rounded-full text-[13px] font-label text-muted-forest hover:bg-warm-white/60 hover:text-deep-forest shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                }
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0 transition-colors"
                  style={{ backgroundColor: isActive ? "var(--botanical-lime, #A3C962)" : "transparent" }}
                  aria-hidden="true"
                />
                {item.label}
              </a>
            );
          })}
          <ArrowFillButton
            btnText="Open Studio"
            href={PAGE_HASH.configure}
            onClick={(event) => onHashLink(event, navigate, "configure")}
            className="ml-space-1 shrink-0"
          />
        </nav>
      </div>
    </header>
  );
}
