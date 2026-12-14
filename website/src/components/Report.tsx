import FindingRow from "@/components/FindingRow";
import KpiTile from "@/components/KpiTile";
import SectionHeader from "@/components/SectionHeader";
import { report } from "@/content/site";

// Monthly audit sample. Every number here is the labeled sample, never real.
export default function Report() {
  return (
    <section
      id="report"
      data-spy="methodology"
      className="mx-auto max-w-page px-8 py-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeader
          eyebrow={report.eyebrow}
          title={report.title}
          className="max-w-[680px]"
        />
        <p className="text-13 text-ink-muted">{report.sampleLabel}</p>
      </div>
      <div className="mt-10 rounded-panel border border-line bg-surface p-7">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          {report.kpis.map((kpi) => (
            <KpiTile key={kpi.label} kpi={kpi} />
          ))}
        </div>
        <ul className="mt-6 flex flex-col gap-2.5">
          {report.findings.map((row) => (
            <FindingRow key={row.title} row={row} />
          ))}
        </ul>
      </div>
    </section>
  );
}
