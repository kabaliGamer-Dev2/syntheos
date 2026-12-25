import ViewHeader from "@/components/archive/shell/ViewHeader";
import EmptyState from "@/components/archive/shared/EmptyState";
import type { ViewId } from "@/lib/workspace";

/**
 * The real view frame for a route entered without its prerequisite: the route's
 * own header, a ledger-composed empty state (numeral in the margin, product copy
 * in the content column) and exactly one recovery action. Never a redirect.
 */
export default function GatedView({
  index,
  title,
  heading,
  body,
  cta,
  onNavigate,
}: {
  index: string;
  title: string;
  heading: string;
  body: string;
  cta: { label: string; view: ViewId };
  onNavigate: (view: ViewId) => void;
}) {
  return (
    <div className="if-view">
      <ViewHeader meta={`${index} / ${title}`} title={title} />
      <div className="if-gated">
        <EmptyState
          numeral="00"
          title={heading}
          body={body}
          gated
          action={{ label: cta.label, onClick: () => onNavigate(cta.view) }}
        />
      </div>
    </div>
  );
}
