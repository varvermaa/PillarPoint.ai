import { findingCard as c, type Tone } from "@/content/site";
import SeverityTag from "@/components/SeverityTag";

const chipStyles: Record<Tone, string> = {
  critical: "bg-critical-bg text-critical-text",
  ok: "bg-ok-bg text-ok-text",
  neutral: "bg-neutral-bg text-ink-soft",
};
const valueStyles: Record<Tone, string> = {
  critical: "text-critical",
  ok: "text-ok",
  neutral: "text-ink-muted",
};

// The hero example: conversation header, two chat bubbles with the wrong
// claim underlined, fact chips, finding box, Right/Real/Stuck footer.
export default function FindingCard() {
  return (
    <div className="min-w-0 grow basis-[490px] rounded-panel border border-line bg-paper p-6">
      <div className="overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-wrap justify-between gap-2 border-b border-line px-[18px] py-3.5 font-mono text-13 text-ink-muted">
          <span>{c.header}</span>
          <span className="font-medium text-accent">{c.tier}</span>
        </div>
        <div className="flex flex-col gap-2.5 p-[18px] text-15">
          <p className="max-w-[85%] self-start rounded-tile bg-neutral-bg px-3.5 py-2.5">
            {c.customer}
          </p>
          <p className="max-w-[85%] self-end rounded-tile bg-accent-soft px-3.5 py-2.5">
            {c.agentBefore}
            <span className="border-b-2 border-critical font-bold text-critical">
              {c.agentClaim}
            </span>
            {c.agentAfter}
          </p>
        </div>
        <ul className="flex flex-wrap gap-2 px-[18px] pb-4 text-13">
          {c.chips.map((chip) => (
            <li
              key={chip.text}
              className={`rounded-sm px-2.5 py-[5px] ${chipStyles[chip.tone]}`}
            >
              {chip.text}
            </li>
          ))}
        </ul>
        <div className="mx-[18px] mb-[18px] rounded-tile border border-critical-line bg-critical-tint px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <SeverityTag severity={c.finding.severity} />
            <span className="font-semibold">{c.finding.title}</span>
          </div>
          <p className="mt-2 text-14 text-ink-muted">
            {c.finding.rule}
            <span className="font-mono">{c.finding.method}</span>
          </p>
        </div>
        <dl className="grid grid-cols-3 border-t border-line text-center text-14">
          {c.checks.map((check) => (
            <div
              key={check.label}
              className="border-r border-line p-3 last:border-r-0"
            >
              <dt className="text-ink-muted">{check.label}</dt>
              <dd className={`font-bold ${valueStyles[check.tone]}`}>
                {check.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-3 text-center text-12 text-ink-muted">{c.caption}</p>
    </div>
  );
}
