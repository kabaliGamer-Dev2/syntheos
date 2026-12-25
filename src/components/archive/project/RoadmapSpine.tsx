import { weeksLabel } from "@/lib/format";

/**
 * §06 build journey: a forest rule with square nodes. Roadmap strings are
 * rendered verbatim — week numbers are never parsed or invented.
 */
export default function RoadmapSpine({
  roadmap,
  weeks,
}: {
  roadmap: string[];
  weeks: number;
}) {
  if (roadmap.length === 0) {
    return <p className="if-prose if-prose--muted">No roadmap was returned for this sheet.</p>;
  }
  return (
    <div className="if-roadmap">
      <p className="if-roadmap__context">
        Planned for {weeksLabel(weeks)}. Steps are shown exactly as returned for this sheet.
      </p>
      <ol className="if-roadmap__list">
        {roadmap.map((step, index) => (
          <li key={`${index}-${step}`} className="if-roadmap__step">
            <span className="if-roadmap__node" aria-hidden="true" />
            <span className="if-roadmap__text">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
