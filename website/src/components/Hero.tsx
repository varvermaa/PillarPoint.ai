import Image from "next/image";
import { hero } from "@/content/site";

// First screen: headline, lead, two calls to action and the lighthouse illustration.
export default function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden py-16 md:py-24"
    >
      {/* Soft amber glow behind the hero; purely decorative */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[20%] -right-[10%] size-glow bg-radial from-amber/12 to-transparent to-70%"
      />

      <div className="relative mx-auto grid w-full max-w-page items-center gap-12 px-6 md:grid-cols-2 md:gap-16">
        <div>
          <p className="mb-4 inline-block rounded-full bg-violet/14 px-3 py-1 text-sm font-medium text-violet">
            {hero.eyebrow}
          </p>
          <h1 id="hero-title" className="text-2xl tracking-title">
            {hero.title}
          </h1>
          <p className="mt-6 max-w-lead text-md text-ink-muted">{hero.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={hero.primary.href} className="btn btn-primary">
              {hero.primary.label}
            </a>
            <a href={hero.secondary.href} className="btn btn-ghost">
              {hero.secondary.label}
            </a>
          </div>
        </div>

        <div>
          <Image
            src={hero.image.src}
            width={hero.image.width}
            height={hero.image.height}
            alt={hero.image.alt}
            preload
            className="h-auto w-full rounded-lg"
          />
        </div>
      </div>
    </section>
  );
}
