import SectionHeader from "@/components/SectionHeader";
import { security } from "@/content/site";

export default function Security() {
  return (
    <section
      id="security"
      data-spy="security"
      className="border-y border-line bg-surface"
    >
      <div className="mx-auto flex max-w-page flex-wrap gap-12 px-8 py-20">
        <SectionHeader
          eyebrow={security.eyebrow}
          title={security.title}
          size="sm"
          className="min-w-0 grow basis-[340px]"
        />
        <div className="grid min-w-0 grow-[2] basis-[520px] grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-8 gap-y-5">
          {security.items.map((item) => (
            <div key={item.title}>
              <h3 className="text-18 leading-[1.3] font-semibold">
                {item.title}
              </h3>
              <p className="mt-1.5 text-ink-muted">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
