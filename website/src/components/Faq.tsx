import SectionHeader from "@/components/SectionHeader";
import { faq } from "@/content/site";

export default function Faq() {
  return (
    <section
      data-spy="security"
      aria-labelledby="faq-title"
      className="mx-auto max-w-page px-8 py-24"
    >
      <SectionHeader title={faq.title} titleId="faq-title" size="sm" />
      <div className="mt-9 grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-x-12 gap-y-7">
        {faq.items.map((item) => (
          <div key={item.title}>
            <h3 className="text-18 leading-[1.3] font-semibold">
              {item.title}
            </h3>
            <p className="mt-2 text-ink-muted">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
