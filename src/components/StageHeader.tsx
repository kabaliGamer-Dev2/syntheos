import { useAutoHideHeader } from "@/app/useAutoHideHeader";
import { PAGE_HASH, onHashLink, type PageId } from "@/app/routes";

interface Stage {
  page: PageId;
  label: string;
  short: string;
}

const STAGES: Stage[] = [
  { page: "configure", label: "Configure", short: "Configure" },
  { page: "ideas", label: "Three Ideas", short: "Ideas" },
  { page: "deep-dive", label: "Deep Dive", short: "Deep dive" },
  { page: "documents", label: "Documents & Agent", short: "Docs" },
];

/**
 * Stage header in the landing's visual language and geometry: brand on the
 * left, navigation on the right, both inside the centred 1360px container.
 * It stays fully transparent so the page gradient reads through it.
 */
export function StageHeader({
  active,
  navigate,
}: {
  active: PageId;
  navigate: (page: PageId) => void;
}) {
  const hidden = useAutoHideHeader();

  return (
    <header
      className={
        "fixed inset-x-0 top-0 z-50 bg-transparent transition-transform duration-300 ease-out motion-reduce:transition-none " +
        (hidden ? "-translate-y-full" : "translate-y-0")
      }
    >
      <div className="w-full mx-auto max-w-[1360px] px-space-4 sm:px-space-8 lg:px-space-12 py-space-2 sm:py-space-3 flex items-center justify-between gap-space-4">
        <a
          href={PAGE_HASH.landing}
          onClick={(event) => onHashLink(event, navigate, "landing")}
          className="flex items-center gap-space-2 rounded-md shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <img
            src="/brand/syntheos-icon.png"
            alt="SYNTH EOS logo"
            width={40}
            height={40}
            draggable={false}
            className="w-10 h-10 shrink-0 select-none object-contain"
          />
          <span className="flex flex-col text-left">
            <span className="font-title text-[15px] leading-none font-semibold tracking-[0.08em] text-deep-forest">
              SYNTH EOS
            </span>
            <span className="font-label text-[11px] leading-none text-muted-forest mt-space-1">
              Botanical Intelligence Atelier
            </span>
          </span>
        </a>

        <nav aria-label="Project journey stages" className="flex items-center gap-space-1 sm:gap-space-2 overflow-x-auto">
          {STAGES.map((stage) => {
            const isActive = stage.page === active;
            return (
              <a
                key={stage.page}
                href={PAGE_HASH[stage.page]}
                aria-current={isActive ? "step" : undefined}
                onClick={(event) => onHashLink(event, navigate, stage.page)}
                className={
                  isActive
                    ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-warm-white/70 px-space-2 py-1 font-label text-[13px] font-semibold text-deep-forest transition-colors duration-200"
                    : "inline-flex shrink-0 items-center gap-1.5 rounded-full px-space-2 py-1 font-label text-[13px] text-muted-forest transition-colors duration-200 hover:bg-warm-white/60 hover:text-deep-forest"
                }
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0 transition-colors"
                  style={{ backgroundColor: isActive ? "var(--botanical-lime, #A3C962)" : "transparent" }}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">{stage.label}</span>
                <span className="sm:hidden">{stage.short}</span>
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
