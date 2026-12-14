import FeatureCard from "@/components/FeatureCard";
import MethodBadge from "@/components/MethodBadge";
import SectionHeader from "@/components/SectionHeader";
import { methodology } from "@/content/site";

export default function Methodology() {
  return (
    <section
      id="methodology"
      data-spy="methodology"
      className="border-y border-line bg-surface"
    >
      <div className="mx-auto max-w-page px-8 py-24">
        <SectionHeader
          eyebrow={methodology.eyebrow}
          title={methodology.title}
          lead={methodology.lead}
        />
        <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
          {methodology.cards.map((card) => (
            <FeatureCard key={card.method} tone="paper">
              <MethodBadge method={card.method} />
              <h3 className="mt-4 text-22 leading-[1.3] font-semibold">
                {card.title}
              </h3>
              <p className="mt-2 text-ink-muted">{card.text}</p>
            </FeatureCard>
          ))}
        </div>
      </div>
    </section>
  );
}
