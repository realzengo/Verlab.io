"use client";

import { useEffect } from "react";

/** Stops the CSS animations of every part of the page that is not on screen
 * (`data-away` in site.css), so a phone only works for what is being looked at. */
export function RestOffscreen() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) target.toggleAttribute("data-away", !isIntersecting);
      },
      { rootMargin: "120px" }
    );
    document.querySelectorAll("main section, .st-marquee-box").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return null;
}
