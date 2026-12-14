// Eyebrow + H2 + optional lead. `size="sm"` is the 36 px H2 (Security, FAQ).
// `dark` swaps in the on-dark colours for the Independence band.
type Props = {
  eyebrow?: string;
  title: string;
  lead?: string;
  titleId?: string;
  size?: "md" | "sm";
  dark?: boolean;
  className?: string;
};

export default function SectionHeader({
  eyebrow,
  title,
  lead,
  titleId,
  size = "md",
  dark = false,
  className = "max-w-section",
}: Props) {
  return (
    <div className={className}>
      {eyebrow && (
        <p
          className={`eyebrow ${dark ? "text-on-dark-accent" : "text-accent"}`}
        >
          {eyebrow}
        </p>
      )}
      <h2
        id={titleId}
        className={`${eyebrow ? "mt-3" : ""} leading-[1.15] ${size === "sm" ? "text-h2-sm" : "text-h2 tracking-h2"}`}
      >
        {title}
      </h2>
      {lead && (
        <p
          className={`mt-4 text-18 ${dark ? "text-on-dark-muted" : "text-ink-muted"}`}
        >
          {lead}
        </p>
      )}
    </div>
  );
}
