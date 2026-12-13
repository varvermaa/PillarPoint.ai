import { howItWorks } from "@/content/site";

// "How it works" section: three numbered steps.
export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="py-16 md:py-24"
    >
      <div className="mx-auto w-full max-w-page px-6">
        <div className="mb-12 max-w-section">
          <p className="mb-3 text-sm font-bold tracking-eyebrow text-violet uppercase">
            {howItWorks.eyebrow}
          </p>
          <h2 id="how-title" className="text-xl">
            {howItWorks.title}
          </h2>
        </div>

        <ol className="grid gap-6 md:grid-cols-3">
          {howItWorks.steps.map((step) => (
            <li
              key={step.number}
              className="relative border-t-2 border-violet p-6"
            >
              <span
                aria-hidden="true"
                className="mb-3 block font-mono text-lg font-bold text-violet"
              >
                {step.number}
              </span>
              <h3 className="text-lg">{step.title}</h3>
              <p className="mt-2 text-ink-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
