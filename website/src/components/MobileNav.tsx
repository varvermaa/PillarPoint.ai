"use client";

import { useEffect, useRef, useState } from "react";
import { headerCta, navLinks } from "@/content/site";

// Nav links plus the small-screen menu toggle. On screens >= md (768px) the
// menu is always shown and the toggle is hidden. Without JavaScript the menu
// stays expanded (the "js:" variant only applies once JS has run).
export default function MobileNav() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Escape closes the open menu and returns focus to the toggle.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Picking a link closes the menu so the target section is visible.
  function onMenuClick(event: React.MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  }

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls="nav-menu"
        onClick={() => setOpen(!open)}
        className="hidden size-tap cursor-pointer items-center justify-center rounded-sm border border-line bg-transparent p-0 js:max-md:inline-flex"
      >
        <span
          aria-hidden="true"
          className="h-0.5 w-5 bg-current shadow-[0_-6px_0_currentColor,0_6px_0_currentColor]"
        />
        <span className="sr-only">Menu</span>
      </button>

      <div
        id="nav-menu"
        onClick={onMenuClick}
        className={`flex flex-wrap items-center gap-x-6 gap-y-2 js:max-md:w-full js:max-md:flex-col js:max-md:items-stretch js:max-md:pb-4 ${open ? "" : "js:max-md:hidden"}`}
      >
        <ul className="flex flex-wrap gap-x-4 gap-y-1 js:max-md:flex-col">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="inline-flex min-h-tap items-center font-medium text-ink-muted no-underline hover:text-ink"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <a href={headerCta.href} className="btn btn-primary px-4 text-sm">
          {headerCta.label}
        </a>
      </div>
    </>
  );
}
