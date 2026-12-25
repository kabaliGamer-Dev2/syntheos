import { useMemo } from "react";
import { renderMarkdown } from "@/lib/markdown";

/** Safe Markdown preview: escape-first React nodes, reading measure, no raw HTML. */
export default function MarkdownView({
  source,
  ariaLabel,
}: {
  source: string;
  ariaLabel: string;
}) {
  const content = useMemo(() => renderMarkdown(source), [source]);
  return (
    <article className="if-md" aria-label={ariaLabel}>
      {content}
    </article>
  );
}
