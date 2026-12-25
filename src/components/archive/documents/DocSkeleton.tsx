import Skeleton from "@/components/archive/shared/Skeleton";

/** Loading composition for the three-pane workspace: nav, preview, handoff. */
export default function DocSkeleton() {
  return (
    <div className="if-workspace if-workspace--loading" aria-hidden="true">
      <div className="if-workspace__nav">
        <Skeleton lines={5} />
      </div>
      <div className="if-workspace__preview">
        <Skeleton lines={9} />
      </div>
      <div className="if-workspace__handoff">
        <Skeleton lines={4} />
      </div>
    </div>
  );
}
