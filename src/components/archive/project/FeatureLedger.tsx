/** §03 numbered feature ledger. Empty arrays get an honest line, never invention. */
export default function FeatureLedger({ features }: { features: string[] }) {
  if (features.length === 0) {
    return <p className="if-prose if-prose--muted">No feature list was returned for this sheet.</p>;
  }
  return (
    <ol className="if-featureledger">
      {features.map((feature, index) => (
        <li key={`${index}-${feature}`} className="if-featureledger__row">
          <span className="if-featureledger__num" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="if-featureledger__text">{feature}</span>
        </li>
      ))}
    </ol>
  );
}
