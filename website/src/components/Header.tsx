import { header, navLinks } from "@/content/site";

// Sticky (md and up) white bar: logo, nav, app link, sign-in, CTA.
// Wraps on phones; it is not sticky there because a wrapped header would
// cover a third of the screen.
// The mark is the same drawing as src/app/icon.svg and source/mark.svg
// (test.mjs keeps those two identical): colours are part of the mark.
export default function Header() {
  return (
    <header className="z-50 border-b border-line bg-surface md:sticky md:top-0">
      <nav
        aria-label="Primary"
        className="relative mx-auto flex max-w-page flex-wrap items-center justify-between gap-4 px-8 py-3.5"
      >
        <a
          href={header.logoHref}
          className="inline-flex min-h-tap items-center gap-2.5 text-20 font-bold no-underline"
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="16" cy="16" r="15" fill="#16213f" stroke="#26345c" />
            <path d="M16 6 26 11v2L16 9z" fill="#ffb347" />
            <rect x="13" y="9" width="6" height="17" rx="1" fill="#eef1f8" />
            <rect x="10" y="25" width="12" height="2" rx="1" fill="#a78bfa" />
          </svg>
          <span>
            PillarPoint<span className="text-accent">.ai</span>
          </span>
        </a>

        <ul className="flex flex-wrap items-center gap-x-7 text-15">
          {navLinks.map((link) => (
            <li key={link.href}>
              {/* ScrollSpy sets aria-current="location" on the section in view. */}
              <a
                href={link.href}
                className="inline-flex min-h-tap items-center border-b-2 border-transparent text-ink no-underline aria-[current=location]:border-accent aria-[current=location]:font-semibold aria-[current=location]:text-accent"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-3 text-15">
          <a
            href={header.openApp.href}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-tap items-center px-3.5 font-semibold no-underline"
          >
            {header.openApp.label}
          </a>
          {header.signIn ? (
            <a
              href={header.signIn.href}
              className="inline-flex min-h-tap items-center px-3.5 no-underline"
            >
              {header.signInLabel}
            </a>
          ) : (
            // No login page exists yet: a disabled button, never a fake link.
            <button
              type="button"
              disabled
              title={header.signInHint}
              className="inline-flex min-h-tap cursor-not-allowed items-center px-3.5 text-ink-muted"
            >
              {header.signInLabel}
            </button>
          )}
          <a
            href={header.cta.href}
            className="btn btn-primary px-[18px] py-3 text-15 no-underline"
          >
            {header.cta.label}
          </a>
        </div>
      </nav>
    </header>
  );
}
