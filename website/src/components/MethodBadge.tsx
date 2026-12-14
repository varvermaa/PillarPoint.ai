import type { Method } from "@/content/site";

// Rule = solid ink, Judge = outline, Estimate = dashed outline.
const styles: Record<Method, string> = {
  Rule: "border border-transparent bg-ink px-2 py-[3px] text-white",
  Judge: "border border-ink bg-surface px-2 py-0.5 text-ink",
  Estimate: "border border-dashed border-ink bg-surface px-2 py-0.5 text-ink",
};

export default function MethodBadge({ method }: { method: Method }) {
  return (
    <span
      className={`inline-block rounded-xs font-mono text-13 font-medium ${styles[method]}`}
    >
      {method}
    </span>
  );
}
