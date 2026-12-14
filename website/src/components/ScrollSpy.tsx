"use client";

import { useEffect } from "react";

// Marks the nav link for the section in view: aria-current="location"
// (the Header's CSS turns that into accent colour, 600 weight, underline).
// Sections opt in with data-spy="<nav id>"; several sections can share one id
// (sections 4-5 -> product, 7-9 -> methodology, 11-13 -> security).
// A 1 px IntersectionObserver band at 120 px from the top fires whenever a
// section edge crosses that line; each time we recompute from the rects.
const LINE = 120;

export default function ScrollSpy() {
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-spy]"),
    );
    const links = Array.from(
      document.querySelectorAll<HTMLAnchorElement>(
        'nav[aria-label="Primary"] a[href^="#"]',
      ),
    );

    function update() {
      // The last section whose top has passed the line is the current one.
      let active = "";
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= LINE) active = el.dataset.spy!;
      }
      for (const a of links) {
        if (a.getAttribute("href") === `#${active}`)
          a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      }
    }

    let observer: IntersectionObserver | undefined;
    function observe() {
      observer?.disconnect();
      const bottom = Math.max(window.innerHeight - LINE - 1, 0);
      observer = new IntersectionObserver(update, {
        rootMargin: `-${LINE}px 0px -${bottom}px 0px`,
      });
      sections.forEach((el) => observer!.observe(el));
      update();
    }

    observe();
    window.addEventListener("resize", observe);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", observe);
    };
  }, []);

  return null;
}
