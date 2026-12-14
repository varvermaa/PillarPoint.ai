import { report, type Severity } from "@/content/site";

// Status is never colour-only: the tag always carries the word.
const styles: Record<Severity, string> = {
  critical: "bg-critical text-white",
  major: "bg-major-bg text-major-text",
  minor: "bg-neutral-bg text-ink-soft",
};

export default function SeverityTag({ severity }: { severity: Severity }) {
  return (
    <span
      className={`rounded-xs px-2 py-[3px] text-12 font-bold ${styles[severity]}`}
    >
      {report.severityLabels[severity]}
    </span>
  );
}
