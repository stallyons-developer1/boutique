/**
 * Animated window scroll (ease-out-quart) used when the product sections open
 * or close. Scroll-snap is switched off while it runs — otherwise the browser
 * re-snaps every frame — and restored at the end. Any wheel/touch/key input
 * from the user hands control back immediately.
 */
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

export function glideTo(top: number, duration: number): Promise<void> {
  return new Promise((resolve) => {
    const root = document.documentElement;
    const from = window.scrollY;
    const dist = top - from;
    if (Math.abs(dist) < 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo(0, top);
      resolve();
      return;
    }

    root.style.scrollSnapType = "none";
    const t0 = performance.now();
    let raf = 0;

    const finish = () => {
      cancelAnimationFrame(raf);
      root.style.scrollSnapType = "";
      for (const ev of STOP_EVENTS) window.removeEventListener(ev, finish);
      resolve();
    };
    const STOP_EVENTS = ["wheel", "touchstart", "keydown"] as const;
    for (const ev of STOP_EVENTS) window.addEventListener(ev, finish, { passive: true });

    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      window.scrollTo(0, from + dist * easeOutQuart(t));
      if (t < 1) raf = requestAnimationFrame(step);
      else finish();
    };
    raf = requestAnimationFrame(step);
  });
}
