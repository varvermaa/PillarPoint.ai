import Link from "next/link";
import MobileNav from "@/components/MobileNav";

// Sticky top bar: logo on the left, navigation (with mobile toggle) on the right.
export default function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-page/92 backdrop-blur-sm">
      <nav
        aria-label="Primary"
        className="relative mx-auto flex min-h-header w-full max-w-page flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-2"
      >
        <Link
          href="/"
          className="inline-flex min-h-tap items-center gap-2 text-lg font-bold text-ink no-underline hover:text-ink"
        >
          {/* Same mark as src/app/icon.svg and the app's source/mark.svg (test.mjs keeps those two identical). */}
          <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            focusable="false"
            className="size-7"
          >
            <circle
              cx="16"
              cy="16"
              r="15"
              className="fill-surface stroke-line"
            />
            <path d="M16 6 26 11v2L16 9z" className="fill-amber" />
            <rect
              x="13"
              y="9"
              width="6"
              height="17"
              rx="1"
              className="fill-ink"
            />
            <rect
              x="10"
              y="25"
              width="12"
              height="2"
              rx="1"
              className="fill-violet"
            />
          </svg>
          <span>
            PillarPoint<span className="text-amber">.ai</span>
          </span>
        </Link>

        <MobileNav />
      </nav>
    </header>
  );
}
