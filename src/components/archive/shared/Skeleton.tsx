/** Static, decorative loading placeholder. Status text lives in the owning panel. */
export default function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="if-skeleton" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className="if-skeleton__line" />
      ))}
    </div>
  );
}
