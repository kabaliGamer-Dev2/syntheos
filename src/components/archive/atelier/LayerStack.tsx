import { LAYER_GROUPS, LAYER_SPECS } from "@/lib/tech-v3";

/**
 * The eight requested full-stack layers as a compact cross-section:
 * BUILD → SPECIALISE → OPERATE, ordinal rows in a two-column grid on desktop.
 */
export default function LayerStack({
  value,
  onChange,
}: {
  value: string[];
  onChange: (layers: string[]) => void;
}) {
  function toggle(name: string): void {
    onChange(value.includes(name) ? value.filter((item) => item !== name) : [...value, name]);
  }

  return (
    <div className="if-layerstack">
      <div className="if-layerstack__head">
        <h3 className="if-layerstack__title" id="if-layers-label">
          Full-stack layers
        </h3>
        <span className="if-layerstack__count">
          {value.length} / 8 chosen
        </span>
      </div>
      <div className="if-layerstack__groups" role="group" aria-labelledby="if-layers-label">
        {LAYER_GROUPS.map((group) => (
          <div className="if-layerstack__group" key={group}>
            <p className="if-layerstack__grouplabel">{group}</p>
            <div className="if-layerstack__grid">
              {LAYER_SPECS.filter((layer) => layer.group === group).map((layer) => {
                const checked = value.includes(layer.name);
                return (
                  <button
                    key={layer.id}
                    type="button"
                    className={`if-layerrow${checked ? " if-layerrow--on" : ""}`}
                    aria-pressed={checked}
                    onClick={() => toggle(layer.name)}
                  >
                    <span className="if-layerrow__ordinal" aria-hidden="true">
                      {String(layer.ordinal).padStart(2, "0")}
                    </span>
                    <span className="if-layerrow__name">{layer.name}</span>
                    <span className="if-layerrow__check" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
