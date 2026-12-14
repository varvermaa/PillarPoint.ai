import { closing } from "@/content/site";

// Closing call to action. id="book" is the target of every "book" link
// (placeholder until a real booking link exists).
export default function ClosingCta() {
  return (
    <section id="book" data-spy="security" className="px-8 pb-24">
      <div className="mx-auto max-w-cta-panel rounded-panel border border-line bg-surface px-10 py-16 text-center">
        <h2 className="text-h2 leading-[1.15] tracking-h2">{closing.title}</h2>
        <p className="mx-auto mt-4 max-w-[620px] text-18 text-ink-muted">
          {closing.lead}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={closing.primary.href}
            className="btn btn-primary px-[22px] py-[15px] text-17"
          >
            {closing.primary.label}
          </a>
          <a
            href={closing.secondary.href}
            className="btn btn-secondary bg-transparent px-[22px] py-3.5 text-17"
          >
            {closing.secondary.label}
          </a>
        </div>
      </div>
    </section>
  );
}
