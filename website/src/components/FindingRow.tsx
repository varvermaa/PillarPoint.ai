import type { FindingRowData } from "@/content/site";
import SeverityTag from "@/components/SeverityTag";

// Severity tag, title (with counts), method. Wraps on phones.
export default function FindingRow({ row }: { row: FindingRowData }) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-tile border border-line px-4 py-3.5">
      <SeverityTag severity={row.severity} />
      <span className="min-w-0 flex-[1_1_320px]">{row.title}</span>
      <span className="font-mono text-13 text-ink-muted">{row.method}</span>
    </li>
  );
}
