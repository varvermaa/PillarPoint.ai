import type { Kpi } from "@/content/site";

// Label, mono value, sub-line. critical / major use the status palette.
const styles = {
  plain: {
    box: "border-line",
    label: "text-ink-muted",
    value: "",
    sub: "text-ink-muted",
  },
  critical: {
    box: "border-critical-line bg-critical-tint",
    label: "text-critical-text",
    value: "text-critical",
    sub: "text-critical-text",
  },
  major: {
    box: "border-major-line bg-major-tint",
    label: "text-major-label",
    value: "text-major",
    sub: "text-major-label",
  },
};

export default function KpiTile({ kpi }: { kpi: Kpi }) {
  const s = styles[kpi.variant ?? "plain"];
  return (
    <div className={`rounded-tile border p-[18px] ${s.box}`}>
      <p className={`text-14 ${s.label}`}>{kpi.label}</p>
      <p className={`mt-1.5 font-mono text-32 font-bold ${s.value}`}>
        {kpi.value}
      </p>
      <p className={`text-13 ${s.sub}`}>{kpi.sub}</p>
    </div>
  );
}
