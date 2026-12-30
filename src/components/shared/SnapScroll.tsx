"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Footer from "@/components/shared/Footer";
import { installSnapAssist } from "@/lib/snapAssist";

/**
 * Native browser scroll with CSS scroll-snap for the section-to-section feel
 * (snapping lives in globals.css: `scroll-snap-type` + `.snap-panel`). Native
 * scroll never locks or freezes, and CSS snap is the browser's own — rock-solid.
 *
 * This component just publishes the `data-scrolled` / `data-scrolledFar` flags
 * from window.scrollY so the navbar + gold prompt button keep reacting.
 */
export default function SnapScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  // checkout brings its own minimal header and footer
  const isCheckout = pathname === "/checkout";

  // reset flags on route change (new page starts at the top)
  useEffect(() => {
    const root = document.documentElement;
    // scroll-snap is only for the home experience; elsewhere it would snap to
    // the footer (the only snap point) and land the page at the bottom on load
    root.dataset.snap = isHome ? "on" : "off";
    root.dataset.scrolled = "false";
    root.dataset.scrolledFar = "false";
    window.dispatchEvent(new Event("scrollstate"));
  }, [pathname, isHome]);

  // trackpad / touch: a short scroll that snapped back moves on to the next
  // section instead of feeling stuck (see snapAssist)
  useEffect(() => {
    if (!isHome) return;
    return installSnapAssist();
  }, [isHome]);

  useEffect(() => {
    const root = document.documentElement;
    let last = -1;
    const onScroll = () => {
      const y = window.scrollY;
      const s = y > 200 ? 2 : y > 30 ? 1 : 0;
      if (s === last) return;
      last = s;
      root.dataset.scrolled = s >= 1 ? "true" : "false";
      root.dataset.scrolledFar = s >= 2 ? "true" : "false";
      window.dispatchEvent(new Event("scrollstate"));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <main className={isHome || isCheckout ? "" : "pt-16"}>{children}</main>
      {isCheckout ? null : isHome ? (
        <FooterReveal />
      ) : (
        <div className="snap-end">
          <Footer />
        </div>
      )}
    </>
  );
}

/**
 * Home only: the footer stays fixed at the bottom of the screen *behind* the
 * page, and the last section scrolls up off it — as if the section was lying
 * on top of a static footer.
 *
 * The wrapper keeps the footer's height in the flow (so the page can scroll
 * that far) and clips its fixed child to that box, so the footer only ever
 * shows in the space the last section has uncovered.
 */
function FooterReveal() {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      data-footer-reveal
      className="snap-end relative"
      style={{ height, clipPath: "inset(0)" }}
    >
      <div ref={innerRef} className="fixed inset-x-0 bottom-0">
        <Footer />
      </div>
    </div>
  );
}
