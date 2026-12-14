import FeatureCard from "@/components/FeatureCard";
import SectionHeader from "@/components/SectionHeader";
import { checks } from "@/content/site";

// Right / Real / Stuck: three numbered cards with "Checked against".
export default function Checks() {
  return (
    <section
      data-spy="product"
      aria-labelledby="checks-title"
      className="border-y border-line bg-surface"
    >
      <div className="mx-auto max-w-page px-8 py-24">
        <SectionHeader
          eyebrow={checks.eyebrow}
          title={checks.title}
          titleId="checks-title"
        />
        <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
          {checks.items.map((item) => (
            <FeatureCard key={item.title} tone="plain">
              <p className="font-mono text-14 text-ink-muted">{item.number}</p>
              <h3 className="mt-2 text-24 leading-[1.3] font-semibold">
                {item.title}
              </h3>
              <p className="mt-2 text-ink-muted">{item.text}</p>
              <p className="mt-4 text-14 text-ink-soft">
                <b>{checks.againstLabel}</b> {item.against}
              </p>
            </FeatureCard>
          ))}
        </div>
      </div>
    </section>
  );
}
