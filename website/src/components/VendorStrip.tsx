import { vendorStrip, vendorsWithImporters } from "@/content/site";

// Only vendors with a tested importer may be named (AGENTS.md: no
// integration claims). The list is empty today, so nothing renders.
export default function VendorStrip() {
  if (vendorsWithImporters.length === 0) return null;
  return (
    <section aria-label="Compatibility" className="border-b border-line">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-center gap-x-10 gap-y-4 px-8 py-7 text-16 text-ink-soft">
        <span className="font-mono text-13 tracking-eyebrow text-ink-muted uppercase">
          {vendorStrip.label}
        </span>
        {vendorsWithImporters.map((name) => (
          <span key={name} className="font-semibold">
            {name}
          </span>
        ))}
      </div>
    </section>
  );
}
