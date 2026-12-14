import type { Step } from "@/content/site";

// Ordered list: 3 px ink top border, mono "Step N", H3, text.
export default function StepList({
  steps,
  label,
}: {
  steps: Step[];
  label: string;
}) {
  return (
    <ol className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-6">
      {steps.map((step, i) => (
        <li key={step.title} className="border-t-[3px] border-ink pt-5">
          <p className="font-mono font-medium">
            {label} {i + 1}
          </p>
          <h3 className="mt-1.5 text-20 leading-[1.3] font-semibold">
            {step.title}
          </h3>
          <p className="mt-2 text-ink-muted">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
