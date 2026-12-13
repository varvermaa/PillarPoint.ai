import { features, type FeatureIcon } from "@/content/site";

// Line icons for the feature cards (24x24, drawn with the current text color).
const icons: Record<FeatureIcon, React.ReactNode> = {
  database: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
      <path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
};

// "Product" section: four feature cards.
export default function Features() {
  return (
    <section
      id="product"
      aria-labelledby="product-title"
      className="border-y border-line bg-raised py-16 md:py-24"
    >
      <div className="mx-auto w-full max-w-page px-6">
        <div className="mb-12 max-w-section">
          <p className="mb-3 text-sm font-bold tracking-eyebrow text-violet uppercase">
            {features.eyebrow}
          </p>
          <h2 id="product-title" className="text-xl">
            {features.title}
          </h2>
          <p className="mt-4 text-md text-ink-muted">{features.lead}</p>
        </div>

        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.items.map((item) => (
            <li
              key={item.title}
              className="h-full rounded-md border border-line bg-surface p-6 shadow-card"
            >
              <div
                aria-hidden="true"
                className="mb-4 grid size-tap place-items-center rounded-sm bg-amber/12 text-amber"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  focusable="false"
                  className="size-6"
                >
                  {icons[item.icon]}
                </svg>
              </div>
              <h3 className="text-lg">{item.title}</h3>
              <p className="mt-2 text-ink-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
