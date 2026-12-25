/**
 * Two labelled specimen-label groups ("Interests matched" / "Skills matched").
 * The label carries the meaning; an empty group renders nothing.
 */
export default function SignalChips({
  interests,
  skills,
}: {
  interests: string[];
  skills: string[];
}) {
  if (interests.length === 0 && skills.length === 0) return null;
  return (
    <div className="if-signals">
      {interests.length > 0 ? (
        <div className="if-signals__group">
          <p className="if-signals__label">Interests matched</p>
          <ul className="if-signals__chips">
            {interests.map((interest, index) => (
              <li key={`${index}-${interest}`} className="if-tag">
                {interest}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {skills.length > 0 ? (
        <div className="if-signals__group">
          <p className="if-signals__label">Skills matched</p>
          <ul className="if-signals__chips">
            {skills.map((skill, index) => (
              <li key={`${index}-${skill}`} className="if-tag">
                {skill}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
