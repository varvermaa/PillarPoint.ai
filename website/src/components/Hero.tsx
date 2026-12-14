import Banner from "@/components/Banner";
import FindingCard from "@/components/FindingCard";
import { hero } from "@/content/site";

// Banner + hero share one white section (id="top"), as in the preview.
export default function Hero() {
  return (
    <section id="top" className="border-b border-line bg-surface">
      <Banner />
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-14 px-8 pt-22 pb-24">
        <div className="min-w-0 grow basis-[480px]">
          <p className="inline-block rounded-pill border border-line-strong px-3 py-1.5 font-mono text-13 font-medium tracking-eyebrow text-ink-soft uppercase">
            {hero.eyebrow}
          </p>
          <h1 className="mt-6 text-h1 leading-[1.08] font-bold tracking-h1">
            {hero.title}
          </h1>
          <p className="mt-6 max-w-[560px] text-20 text-ink-muted">
            {hero.lead}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a
              href={hero.primary.href}
              className="btn btn-primary px-[22px] py-[15px] text-17"
            >
              {hero.primary.label}
            </a>
            <a
              href={hero.secondary.href}
              className="btn btn-secondary px-[22px] py-3.5 text-17"
            >
              {hero.secondary.label}
            </a>
          </div>
          <p className="mt-7 text-14 text-ink-muted">{hero.trust}</p>
          <p className="mt-2 font-mono text-12 text-ink-muted">
            {hero.prototypeNote}
          </p>
        </div>
        <FindingCard />
      </div>
    </section>
  );
}
