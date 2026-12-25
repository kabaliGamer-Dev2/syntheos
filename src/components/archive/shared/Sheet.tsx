import type { ReactNode } from "react";

type SheetTag = "div" | "section" | "article" | "header";

/**
 * A sheet: warm-white surface, hairline rule, 4px corner, warm low shadow.
 * `paperStack` adds the 6px offset signature edge — use at most once per view.
 */
export default function Sheet({
  as: Tag = "div",
  paperStack = false,
  className,
  children,
}: {
  as?: SheetTag;
  paperStack?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const classes = ["if-sheet", paperStack ? "if-sheet--stack" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");
  return <Tag className={classes}>{children}</Tag>;
}
