import { Icon } from "@/components/Icon";
import { TECH_LOGOS } from "@/lib/tech-logos";

interface TechLogoProps {
  id: string;
  className?: string;
  /** Render every mark in a single flat colour instead of its brand colour. */
  monochrome?: string;
}

/**
 * Renders the official brand mark for a stack technology. Unknown or custom
 * entries fall back to a small sprite icon so the grid never shows a gap.
 */
export function TechLogo({ id, className = "w-4 h-4", monochrome }: TechLogoProps) {
  const glyph = TECH_LOGOS[id];

  if (!glyph) {
    return <Icon name="sparkles" className={className} strokeWidth={2} />;
  }

  if ("fallback" in glyph) {
    return (
      <span style={{ color: monochrome ?? glyph.color }} className="inline-flex">
        <Icon name={glyph.fallback} className={className} strokeWidth={2} />
      </span>
    );
  }

  return (
    <svg
      role="img"
      aria-label={glyph.title}
      viewBox="0 0 24 24"
      className={className}
      fill={monochrome ?? `#${glyph.hex}`}
    >
      <path d={glyph.path} />
    </svg>
  );
}
