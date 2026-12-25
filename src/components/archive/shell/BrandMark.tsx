import type { SVGProps } from "react";

/**
 * The single custom (non-Lucide) brand mark: a filed botanical leaf.
 * `decorative` when the product name is already visible next to it.
 */
export default function BrandMark({
  size = 28,
  decorative = false,
  ...rest
}: { size?: number; decorative?: boolean } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "IdeaForge"}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
      {...rest}
    >
      <path d="M5.5 22.5c0-8.4 5.6-13.2 17-14.2-1 10.7-6.2 16.2-17 14.2Z" />
      <path d="M5.5 22.5c3.7-4.9 7.7-8 12.8-9.8" />
      <path d="M5.5 22.5v3.2" />
    </svg>
  );
}
