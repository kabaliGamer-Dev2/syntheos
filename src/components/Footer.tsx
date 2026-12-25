/** Compact shared footer for the workspace screens — landing gradient, smaller size. */
export function Footer({ label }: { label: string; landing?: boolean }) {
  return (
    <footer
      className="relative overflow-hidden border-t border-muted-forest/40 text-on-deep-forest"
      style={{
        background: "linear-gradient(180deg, #446B36 0%, #2C4E2B 26%, #1A3523 58%, #102317 100%)",
      }}
    >
      <div className="w-full max-w-[1180px] mx-auto px-space-4 sm:px-space-6 lg:px-space-8 py-space-3 flex flex-wrap items-center justify-between gap-x-space-4 gap-y-space-2">
        <div className="flex items-center gap-space-2">
          <span className="w-8 h-8 rounded-full bg-warm-white ring-1 ring-warm-white/40 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/brand/syntheos-icon.png"
              alt="SYNTH EOS logo"
              width={32}
              height={32}
              draggable={false}
              className="w-full h-full select-none object-contain scale-[1.12]"
            />
          </span>
          <span className="font-title text-[12px] font-semibold tracking-[0.1em] text-warm-white leading-none">
            SYNTH EOS
          </span>
        </div>
        <span className="font-label text-[10.5px] text-soft-sage">{label}</span>
        <span className="font-label text-[10.5px] text-soft-sage">© 2026 SYNTH EOS</span>
      </div>
    </footer>
  );
}
