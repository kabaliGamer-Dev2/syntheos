import { derivedSkills } from "@/lib/tech-v3";

/**
 * §04 two ruled tables from the real `stack`/`skills_used` arrays, plus the
 * "what we're building with" composition: the profile languages and layers from
 * the generation snapshot, grouped and counted.
 */
export default function StackPanel({
  stack,
  skillsUsed,
  languages,
  layers,
  onOpenAtelier,
}: {
  stack: string[];
  skillsUsed: string[];
  languages: string[];
  layers: string[];
  onOpenAtelier: () => void;
}) {
  const composition = derivedSkills(languages, layers, []);
  const hasComposition = languages.length > 0 || layers.length > 0;
  return (
    <div className="if-stackpanel if-stackpanel--v3">
      {hasComposition ? (
        <div className="if-stackpanel__composition">
          <div className="if-stackpanel__table">
            <h3 className="if-stackpanel__title">Languages</h3>
            <ul className="if-signals__chips">
              {languages.map((item, index) => (
                <li key={`${index}-${item}`} className="if-tag">
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="if-stackpanel__table">
            <h3 className="if-stackpanel__title">Layers</h3>
            {layers.length > 0 ? (
              <ol className="if-signals__chips">
                {layers.map((item, index) => (
                  <li key={`${index}-${item}`} className="if-tag if-tag--quiet">
                    {String(index + 1).padStart(2, "0")} {item}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="if-prose if-prose--muted">No layers were chosen.</p>
            )}
          </div>
          <div className="if-stackpanel__table">
            <h3 className="if-stackpanel__title">Implied tools</h3>
            {composition.length > 0 ? (
              <ul className="if-signals__chips">
                {composition.slice(0, 8).map((item, index) => (
                  <li key={`${index}-${item}`} className="if-tag if-tag--quiet">
                    {item}
                  </li>
                ))}
                {composition.length > 8 ? (
                  <li className="if-tag if-tag--quiet">+{composition.length - 8} more</li>
                ) : null}
              </ul>
            ) : (
              <p className="if-prose if-prose--muted">No tools are implied yet.</p>
            )}
          </div>
        </div>
      ) : (
        <p className="if-stackpanel__empty">
          No languages or layers were chosen for this request — the stack came from the sheet.{" "}
          <button type="button" className="if-linkbutton" onClick={onOpenAtelier}>
            Choose languages at the Atelier
          </button>
        </p>
      )}
      <div className="if-stackpanel__table">
        <h3 className="if-stackpanel__title">Stack</h3>
        {stack.length > 0 ? (
          <ul className="if-signals__chips">
            {stack.map((item, index) => (
              <li key={`${index}-${item}`} className="if-tag">
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="if-prose if-prose--muted">No stack was returned for this sheet.</p>
        )}
      </div>
      <div className="if-stackpanel__table">
        <h3 className="if-stackpanel__title">Skills used</h3>
        {skillsUsed.length > 0 ? (
          <ul className="if-signals__chips">
            {skillsUsed.map((item, index) => (
              <li key={`${index}-${item}`} className="if-tag if-tag--quiet">
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="if-prose if-prose--muted">No skills list was returned for this sheet.</p>
        )}
      </div>
    </div>
  );
}
