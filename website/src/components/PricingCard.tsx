import { pricing, type PricingCardData } from "@/content/site";

// Name, price, unit, description, footer note or CTA. The featured (Verified)
// card has a 2 px accent border; padding drops 1 px so heights match.
export default function PricingCard({ card }: { card: PricingCardData }) {
  return (
    <li
      className={`flex flex-col gap-3 rounded-card bg-surface ${card.featured ? "border-2 border-accent p-[27px]" : "border border-line p-7"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-20 leading-[1.3] font-semibold">{card.name}</h3>
        {card.hypothesis && (
          <span className="rounded-xs border border-dashed border-ink-muted px-1.5 font-mono text-12 text-ink-muted uppercase">
            {pricing.hypothesisTag}
          </span>
        )}
      </div>
      <p>
        <span className={`text-36 font-bold ${card.mono ? "font-mono" : ""}`}>
          {card.price}
        </span>
        {card.unit && <span className="text-ink-muted"> {card.unit}</span>}
      </p>
      <p className="text-ink-muted">{card.text}</p>
      {card.note && (
        <p className="mt-auto text-14 text-ink-muted">{card.note}</p>
      )}
      {card.cta && (
        <a
          href={card.cta.href}
          className={`mt-auto btn px-[18px] ${card.ctaVariant === "primary" ? "btn-primary" : "btn-secondary bg-transparent"}`}
        >
          {card.cta.label}
        </a>
      )}
    </li>
  );
}
