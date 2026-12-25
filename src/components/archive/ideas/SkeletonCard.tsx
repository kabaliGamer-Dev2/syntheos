import { ArrowRight } from "lucide-react";

/** Loading placeholder matching the three-zone sheet geometry; no shimmer. */
export default function SkeletonCard({ rank }: { rank: number }) {
  return (
    <div className="if-ideasheet if-ideasheet--skeleton" aria-hidden="true">
      <div className="if-ideasheet__margin">
        <span className="if-skelblock if-skelblock--numeral">{String(rank).padStart(2, "0")}</span>
        <span className="if-skelblock" />
        <span className="if-skelblock if-skelblock--short" />
        <ArrowRight size={14} strokeWidth={1.75} className="if-skelblock--dim" />
      </div>
      <div className="if-ideasheet__narrative">
        <span className="if-skelblock if-skelblock--title" />
        <span className="if-skelblock" />
        <span className="if-skelblock if-skelblock--wide" />
        <span className="if-skelblock if-skelblock--short" />
      </div>
      <div className="if-ideasheet__ledger">
        <div className="if-meter__ticks">
          {Array.from({ length: 12 }, (_, index) => (
            <span key={index} className="if-meter__tick" />
          ))}
        </div>
        <span className="if-skelblock" />
        <span className="if-skelblock if-skelblock--short" />
      </div>
    </div>
  );
}
