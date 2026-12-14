"use client";

import { useRef, useState } from "react";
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
// Ring drawn around whatever the selected check compared.
const lit = "outline-2 outline-offset-2 outline-accent";

// The hero example. Client component only because the Right / Real / Stuck
// row is a tab list: picking a tab shows what that check compared and
// highlights it in the conversation.
export default function FindingCard() {
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const highlights = c.checks[selected].highlights;

  // Arrow keys / Home / End move focus and selection (automatic activation).
  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = c.checks.length - 1;
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % c.checks.length
        : event.key === "ArrowLeft"
          ? (index - 1 + c.checks.length) % c.checks.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : -1;
    if (next < 0) return;
    event.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus();
  }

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
            <span
              className={`border-b-2 border-critical font-bold text-critical ${highlights.includes("claim") ? lit : ""}`}
            >
              {c.agentClaim}
            </span>
            {c.agentAfter}
          </p>
        </div>
        <ul className="flex flex-wrap gap-2 px-[18px] pb-4 text-13">
          {c.chips.map((chip) => (
            <li
              key={chip.id}
              className={`rounded-sm px-2.5 py-[5px] ${chipStyles[chip.tone]} ${highlights.includes(chip.id) ? lit : ""}`}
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
        <div
          role="tablist"
          aria-label={c.checksLabel}
          className="grid grid-cols-3 border-t border-line text-center text-14"
        >
          {c.checks.map((check, i) => (
            <button
              key={check.label}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`check-tab-${i}`}
              aria-selected={i === selected}
              aria-controls="check-panel"
              tabIndex={i === selected ? 0 : -1}
              onClick={() => setSelected(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`min-h-tap cursor-pointer border-r border-line p-3 last:border-r-0 focus-visible:-outline-offset-3 ${i === selected ? "bg-accent-soft" : "hover:bg-paper"}`}
            >
              <span className="block text-ink-muted">{check.label}</span>
              <span className={`block font-bold ${valueStyles[check.tone]}`}>
                {check.value}
              </span>
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          id="check-panel"
          aria-labelledby={`check-tab-${selected}`}
          className="border-t border-line px-[18px] py-3.5 text-14"
        >
          <p className="font-mono text-12 text-ink-muted">{c.detailLabel}</p>
          <p className="mt-1">{c.checks[selected].detail}</p>
        </div>
      </div>
      <p className="mt-3 text-center text-12 text-ink-muted">{c.caption}</p>
    </div>
  );
}
