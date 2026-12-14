import { banner } from "@/content/site";

// Announcement band. Wording is a placeholder until the owner confirms it.
export default function Banner() {
  return (
    <div className="border-b border-line bg-accent-soft">
      <p className="mx-auto flex max-w-page flex-wrap items-center justify-center gap-x-3.5 gap-y-1 px-8 py-3 text-center text-15">
        <span>{banner.text}</span>
        <a
          href={banner.link.href}
          className="inline-flex min-h-tap items-center py-1.5 font-semibold text-accent"
        >
          {banner.link.label}
        </a>
      </p>
    </div>
  );
}
