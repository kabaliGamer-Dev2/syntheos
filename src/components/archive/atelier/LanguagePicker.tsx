import { Check } from "lucide-react";
import { LANGUAGE_GROUPS, LANGUAGE_SPECS } from "@/lib/tech-v3";

/** 12 languages across WEB / GENERAL / SYSTEMS / MOBILE / DATA, multi-select. */
export default function LanguagePicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (languages: string[]) => void;
}) {
  function toggle(name: string): void {
    onChange(value.includes(name) ? value.filter((item) => item !== name) : [...value, name]);
  }

  return (
    <div className="if-languages">
      <div className="if-languages__head">
        <h3 className="if-languages__title" id="if-languages-label">
          Languages
        </h3>
        <span className="if-languages__count">{value.length} / 12 selected</span>
      </div>
      <div className="if-languages__groups" role="group" aria-labelledby="if-languages-label">
        {LANGUAGE_GROUPS.map((group) => {
          const specs = LANGUAGE_SPECS.filter((spec) => spec.group === group);
          return (
            <div className="if-languages__group" key={group}>
              <p className="if-languages__grouplabel">{group}</p>
              <div className="if-languages__chips">
                {specs.map((spec) => {
                  const checked = value.includes(spec.name);
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      className={`if-langchip${checked ? " if-langchip--on" : ""}`}
                      aria-pressed={checked}
                      onClick={() => toggle(spec.name)}
                    >
                      {checked ? <Check size={12} strokeWidth={2} aria-hidden="true" /> : null}
                      {spec.name}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
