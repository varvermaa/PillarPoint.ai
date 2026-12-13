import { footerLinks, SITE_NAME } from "@/content/site";

// Site footer: copyright on the left, small link list on the right.
export default function Footer() {
  // Static export: the year is fixed at build time.
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line py-8 text-sm text-ink-muted">
      <div className="mx-auto flex w-full max-w-page flex-col gap-3 px-6 md:flex-row md:items-center md:justify-between">
        <p>
          &copy; {year} {SITE_NAME}. All rights reserved.
        </p>
        <ul className="flex flex-wrap gap-x-6">
          {footerLinks.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="inline-flex min-h-tap items-center text-ink-muted hover:text-ink"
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
