import { footer } from "@/content/site";

export default function Footer() {
  // Static export: the year is fixed at build time.
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-page flex-wrap justify-between gap-4 p-8 text-14 text-ink-muted">
        <p>
          &copy; {year} {footer.text}
        </p>
        <ul className="flex flex-wrap gap-x-6">
          {footer.links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="inline-flex min-h-tap items-center text-ink-muted"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
