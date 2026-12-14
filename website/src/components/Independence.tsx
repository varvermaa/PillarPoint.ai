import SectionHeader from "@/components/SectionHeader";
import { independence } from "@/content/site";

// Dark band with five commitments.
export default function Independence() {
  return (
    <section
      data-spy="methodology"
      aria-labelledby="independence-title"
      className="bg-ink text-paper"
    >
      <div className="mx-auto flex max-w-page flex-wrap gap-14 px-8 py-24">
        <SectionHeader
          dark
          eyebrow={independence.eyebrow}
          title={independence.title}
          titleId="independence-title"
          lead={independence.lead}
          className="min-w-0 grow basis-[380px]"
        />
        <ul className="flex min-w-0 grow basis-[480px] flex-col gap-[18px] text-17">
          {independence.items.map((item, i) => (
            <li key={item} className="flex gap-3.5">
              <span
                aria-hidden="true"
                className="font-mono text-on-dark-accent"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
