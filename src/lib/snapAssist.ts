import { glideTo } from "@/lib/glideTo";

/**
 * Directional help for CSS scroll-snap on trackpads and touch.
 *
 * With `scroll-snap-type: mandatory` the browser picks the snap position
 * nearest to where a gesture ends. A mouse-wheel tick is snapped in its
 * direction, but a trackpad or finger scroll is not: a short scroll that ends
 * less than half a screen past a snap point springs back to where it started.
 * That is felt as a jerk, and at the bottom of a tall section (EditorialGrid,
 * CreationsGrid, the product gallery) it looks like the page is stuck, because
 * every small scroll is pulled back.
 *
 * This watches each gesture. If the user clearly scrolled one way but the page
 * settled back where the gesture began, it glides on to the next snap position
 * in that direction. The snap points themselves stay pure CSS.
 */

/** px of intended scroll that counts as a deliberate gesture */
const MIN_INTENT = 40;
/** a new wheel gesture starts after this long without wheel input */
const GESTURE_GAP = 500;
const GLIDE_MS = 700;

/** Every resting position the CSS snap points allow, sorted. */
function snapPositions() {
  const H = window.innerHeight;
  const max = document.documentElement.scrollHeight - H;
  const out: number[] = [];
  for (const el of document.querySelectorAll<HTMLElement>(".snap-start, .snap-end, .snap-center")) {
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    const top = r.top + window.scrollY;
    const align = getComputedStyle(el).scrollSnapAlign;
    if (align.includes("end")) out.push(top + r.height - H);
    else if (align.includes("center")) out.push(top + r.height / 2 - H / 2);
    else out.push(top);
    // a section taller than the screen can also rest showing its last screen
    if (r.height > H + 1 && !align.includes("end")) out.push(top + r.height - H);
  }
  return out.map((p) => Math.round(Math.min(Math.max(p, 0), max))).sort((a, b) => a - b);
}

/** Next snap position past `y` in direction `dir` (1 = down, -1 = up). */
function nextPosition(y: number, dir: 1 | -1) {
  const ps = snapPositions();
  if (dir > 0) return ps.find((p) => p > y + 2) ?? null;
  for (let i = ps.length - 1; i >= 0; i--) if (ps[i] < y - 2) return ps[i];
  return null;
}

export function installSnapAssist() {
  const root = document.documentElement;
  // Where the page last came to rest. The gesture is measured from here, not
  // from scrollY at the first wheel event: Chrome scrolls before a passive
  // wheel listener runs, so by then the page has already moved.
  let rest = window.scrollY;
  let active = false;
  let intent = 0;
  let lastWheel = 0;
  let touchY = 0;
  let timer = 0;

  const snapOn = () =>
    root.dataset.snap === "on" &&
    root.style.scrollSnapType !== "none" && // a glide is running
    getComputedStyle(root).scrollSnapType !== "none";

  const onWheel = (e: WheelEvent) => {
    const now = performance.now();
    if (!active || now - lastWheel > GESTURE_GAP) {
      active = true;
      intent = 0;
    }
    lastWheel = now;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    intent += e.deltaY * unit;
  };
  const onTouchStart = (e: TouchEvent) => {
    active = true;
    intent = 0;
    touchY = e.touches[0]?.clientY ?? 0;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!active) return;
    intent = touchY - (e.touches[0]?.clientY ?? touchY);
  };

  const settle = () => {
    const from = rest;
    rest = window.scrollY;
    if (!active) return; // keyboard, scrollbar, or our own glide
    const want = intent;
    active = false;
    intent = 0;
    if (Math.abs(want) < MIN_INTENT || !snapOn()) return;
    const dir = want > 0 ? 1 : -1;
    const y = window.scrollY;
    // how far the page actually went the way the user pushed it
    const moved = (y - from) * dir;
    if (moved >= Math.min(Math.abs(want) * 0.25, 60)) return; // it went; leave it
    const target = nextPosition(y, dir);
    if (target !== null) void glideTo(target, GLIDE_MS);
  };

  // `scrollend` fires once scrolling, momentum and the snap have all finished;
  // where it is missing, wait for scroll events to stop instead
  const hasScrollEnd = "onscrollend" in window;
  const onScroll = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(settle, 150);
  };

  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  if (hasScrollEnd) window.addEventListener("scrollend", settle);
  else window.addEventListener("scroll", onScroll, { passive: true });

  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    if (hasScrollEnd) window.removeEventListener("scrollend", settle);
    else window.removeEventListener("scroll", onScroll);
  };
}
