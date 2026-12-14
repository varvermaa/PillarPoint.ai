import PricingCard from "@/components/PricingCard";
import SectionHeader from "@/components/SectionHeader";
import { pricing } from "@/content/site";

export default function Pricing() {
  return (
    <section
      id="pricing"
      data-spy="pricing"
      className="mx-auto max-w-page px-8 py-24"
    >
      <SectionHeader eyebrow={pricing.eyebrow} title={pricing.title} />
      <p className="mt-4 font-mono text-13 text-ink-muted">
        {pricing.hypothesisNote}
      </p>
      <ul className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
        {pricing.cards.map((card) => (
          <PricingCard key={card.name} card={card} />
        ))}
      </ul>
    </section>
  );
}
