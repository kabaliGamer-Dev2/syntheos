import { X } from "lucide-react";
import type { Profile } from "@/lib/workspace";

/** §02 margin: counts, chosen lists and one clear action. */
export default function CompositionSummary({
  profile,
  onChange,
}: {
  profile: Profile;
  onChange: (profile: Profile) => void;
}) {
  function removeLanguage(name: string): void {
    onChange({ ...profile, languages: profile.languages.filter((item) => item !== name) });
  }

  function removeLayer(name: string): void {
    onChange({ ...profile, layers: profile.layers.filter((item) => item !== name) });
  }

  return (
    <div className="if-compsummary" aria-label="Build composition">
      <p className="if-plate if-compsummary__plate">COMPOSITION</p>
      <dl className="if-compsummary__rows">
        <div className="if-compsummary__row">
          <dt>Languages</dt>
          <dd>{profile.languages.length} / 12</dd>
        </div>
        <div className="if-compsummary__row">
          <dt>Layers</dt>
          <dd>{profile.layers.length} / 8</dd>
        </div>
        <div className="if-compsummary__row">
          <dt>Description</dt>
          <dd>{profile.notes.trim().length} / 1,000</dd>
        </div>
      </dl>
      {profile.languages.length > 0 ? (
        <div className="if-compsummary__chosen">
          <p className="if-compsummary__chosenlabel">CHOSEN LANGUAGES</p>
          <ul className="if-compsummary__list">
            {profile.languages.map((language) => (
              <li key={language} className="if-compsummary__chip">
                {language}
                <button
                  type="button"
                  className="if-compsummary__remove"
                  aria-label={`Remove ${language}`}
                  onClick={() => removeLanguage(language)}
                >
                  <X size={11} strokeWidth={2} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {profile.layers.length > 0 ? (
        <div className="if-compsummary__chosen">
          <p className="if-compsummary__chosenlabel">CHOSEN LAYERS</p>
          <ul className="if-compsummary__list if-compsummary__list--layers">
            {profile.layers.map((layer) => (
              <li key={layer} className="if-compsummary__layer">
                <span>{layer}</span>
                <button
                  type="button"
                  className="if-compsummary__remove"
                  aria-label={`Remove ${layer}`}
                  onClick={() => removeLayer(layer)}
                >
                  <X size={11} strokeWidth={2} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button
        type="button"
        className="if-compsummary__clear"
        onClick={() => onChange({ ...profile, languages: [], layers: [], skills: [] })}
      >
        Clear composition
      </button>
    </div>
  );
}
