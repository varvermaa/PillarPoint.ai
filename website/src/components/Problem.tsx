import FeatureCard from "@/components/FeatureCard";
import SectionHeader from "@/components/SectionHeader";
import { problem } from "@/content/site";

export default function Problem() {
  return (
    <section
      id="product"
      data-spy="product"
      className="mx-auto max-w-page px-8 py-24"
    >
      <SectionHeader
        eyebrow={problem.eyebrow}
        title={problem.title}
        lead={problem.lead}
      />
      <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6">
        {problem.cards.map((card) => (
          <FeatureCard key={card.title}>
            <h3 className="text-20 leading-[1.3] font-semibold">
              {card.title}
            </h3>
            <p className="mt-2.5 text-ink-muted">{card.text}</p>
          </FeatureCard>
        ))}
      </div>
    </section>
  );
}
