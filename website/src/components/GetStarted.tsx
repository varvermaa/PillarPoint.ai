import { getStarted } from "@/content/site";

// Call-to-action band. It follows a section, so there is no top padding.
export default function GetStarted() {
  return (
    <section
      id="get-started"
      aria-labelledby="cta-title"
      className="pb-16 md:pb-24"
    >
      <div className="mx-auto w-full max-w-page px-6">
        <div className="rounded-lg border border-line bg-surface bg-radial-[circle_at_50%_0%] from-amber/12 to-transparent to-60% px-6 py-12 text-center shadow-panel md:p-16">
          <h2 id="cta-title" className="text-xl">
            {getStarted.title}
          </h2>
          <p className="mx-auto mt-4 max-w-cta text-ink-muted">
            {getStarted.text}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={getStarted.primary.href} className="btn btn-primary">
              {getStarted.primary.label}
            </a>
            <a href={getStarted.secondary.href} className="btn btn-ghost">
              {getStarted.secondary.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
