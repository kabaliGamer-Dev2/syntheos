const CELLS = [
  { numeral: "01", label: "BRIEF" },
  { numeral: "02", label: "STACK" },
  { numeral: "03", label: "ENGINE" },
  { numeral: "04", label: "LOGIC" },
];

/** Four always-on bands; sticky under the viewport top. Static text, not links. */
export default function AtelierIndex() {
  return (
    <ol className="if-atelierindex" aria-label="Atelier sections">
      {CELLS.map((cell) => (
        <li className="if-atelierindex__cell" key={cell.numeral}>
          <span className="if-atelierindex__num">{cell.numeral}</span>
          <span className="if-atelierindex__label">{cell.label}</span>
        </li>
      ))}
    </ol>
  );
}
