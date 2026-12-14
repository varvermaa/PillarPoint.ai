import SectionHeader from "@/components/SectionHeader";
import StepList from "@/components/StepList";
import { howItWorks } from "@/content/site";

export default function HowItWorks() {
  return (
    <section id="how" data-spy="how" className="mx-auto max-w-page px-8 py-24">
      <SectionHeader eyebrow={howItWorks.eyebrow} title={howItWorks.title} />
      <StepList steps={howItWorks.steps} label={howItWorks.stepLabel} />
    </section>
  );
}
