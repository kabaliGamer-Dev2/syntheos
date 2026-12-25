import type { Profile } from "@/lib/workspace";

/** §01 margin: four rows, description first. */
export default function BriefIndex({ profile }: { profile: Profile }) {
  const rows = [
    { label: "Description", value: `${profile.notes.trim().length} / 1,000` },
    { label: "Interests", value: String(profile.interests.length) },
    { label: "Languages", value: `${profile.languages.length} / 12` },
    { label: "Layers", value: `${profile.layers.length} / 8` },
  ];

  return (
    <div className="if-briefindex" aria-label="Brief index">
      <p className="if-plate if-briefindex__plate">BRIEF</p>
      <dl className="if-briefindex__rows">
        {rows.map((row) => (
          <div className="if-briefindex__row" key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
