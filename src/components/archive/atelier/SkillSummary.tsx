import { X } from "lucide-react";
import Button from "@/components/archive/shared/Button";
import IconButton from "@/components/archive/shared/IconButton";
import { TECH_TOTAL } from "@/lib/tech";

/**
 * The sticky chosen-technology ledger in the section margin: count, per-item
 * removal and a clear action. The live count is announced.
 */
export default function SkillSummary({
  selected,
  onRemove,
  onClear,
}: {
  selected: string[];
  onRemove: (skill: string) => void;
  onClear: () => void;
}) {
  return (
    <section className="if-skillsummary" aria-label="Chosen technologies">
      <div className="if-skillsummary__head">
        <h3 className="if-skillsummary__title">Chosen</h3>
        <span className="if-skillsummary__count">
          {selected.length} / {TECH_TOTAL}
        </span>
      </div>
      {selected.length === 0 ? (
        <p className="if-skillsummary__empty">No technologies selected yet.</p>
      ) : (
        <ul className="if-skillsummary__list">
          {selected.map((skill) => (
            <li key={skill} className="if-token if-token--quiet">
              <span className="if-token__text">{skill}</span>
              <IconButton
                label={`Remove ${skill}`}
                icon={<X size={14} strokeWidth={1.75} aria-hidden="true" />}
                size="sm"
                tooltip={false}
                onClick={() => onRemove(skill)}
              />
            </li>
          ))}
        </ul>
      )}
      {selected.length > 0 ? (
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear all
        </Button>
      ) : null}
      <p className="if-sr-only" role="status">
        {selected.length} of {TECH_TOTAL} technologies selected
      </p>
    </section>
  );
}
