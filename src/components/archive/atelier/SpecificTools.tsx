import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import Button from "@/components/archive/shared/Button";
import { layerCategories, relevantTools } from "@/lib/tech-v3";

/**
 * Derived tools: only the categories implied by the chosen layers. Disabled
 * until a layer is chosen (no language-derived list, no dead “54 implied” copy).
 */
export default function SpecificTools({
  layers,
  value,
  onChange,
}: {
  layers: string[];
  value: string[];
  onChange: (skills: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const categories = layerCategories(layers);
  const available = relevantTools(layers);
  const enabled = layers.length > 0;
  const selected = value.filter((tool) => available.includes(tool)).length;

  function toggle(tool: string): void {
    onChange(value.includes(tool) ? value.filter((item) => item !== tool) : [...value, tool]);
  }

  const label = enabled
    ? open
      ? "Specific tools · optional refinement"
      : `Specific tools · ${selected} selected · ${available.length} available`
    : "Specific tools · choose a layer to narrow the tools";

  return (
    <div className="if-tools">
      <Button
        variant="ghost"
        fullWidth
        aria-expanded={enabled ? open : false}
        aria-controls="if-tools-body"
        aria-disabled={!enabled}
        disabled={!enabled}
        onClick={() => setOpen((current) => !current)}
        iconRight={
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className={`if-modeldeck__chevron${open ? " if-modeldeck__chevron--open" : ""}`}
          />
        }
      >
        {label}
      </Button>
      {open && enabled ? (
        <div className="if-tools__body" id="if-tools-body">
          <p className="if-tools__hint">
            Choose the tools the fit chips should match. Unselected categories stay available.
          </p>
          {categories.map((category) => (
            <div className="if-tools__category" key={category.id}>
              <p className="if-tools__categorylabel">{category.label}</p>
              <div className="if-tools__chips">
                {category.tools.map((tool) => {
                  const checked = value.includes(tool);
                  return (
                    <button
                      key={tool}
                      type="button"
                      className={`if-toolchip${checked ? " if-toolchip--on" : ""}`}
                      aria-pressed={checked}
                      onClick={() => toggle(tool)}
                    >
                      {checked ? <X size={10} strokeWidth={2} aria-hidden="true" /> : null}
                      {tool}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={() => onChange(value.filter((tool) => !available.includes(tool)))}>
            Clear tools
          </Button>
        </div>
      ) : null}
    </div>
  );
}
