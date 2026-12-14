import type { ReactNode } from "react";

// White card, 1 px line, radius 12, padding 28. `tone="paper"` is the
// off-white variant used on the white Methodology band.
type Props = {
  children: ReactNode;
  tone?: "surface" | "paper" | "plain";
};

export default function FeatureCard({ children, tone = "surface" }: Props) {
  const bg =
    tone === "paper" ? "bg-paper" : tone === "surface" ? "bg-surface" : "";
  return (
    <div className={`rounded-card border border-line p-7 ${bg}`}>
      {children}
    </div>
  );
}
