/**
 * "Add to wishlist" flight: a filled heart pops up over the clicked element,
 * then flies into the header's wishlist icon (the element marked
 * `data-wishlist-target`), which gives a little bump when it lands.
 *
 * Timeline (measured on the reference):
 *   0–300ms     pop: heart scales 1 → 3 over the source box (ease-out-cubic)
 *   340–1000ms  flight: box moves/shrinks onto the header icon while the heart
 *               scales 3 → 1  (660ms, cubic-bezier(0.15,0.1,0.25,1))
 *   1000ms+     landing: icon dips to 0.8 and springs back (~220ms), the
 *               flying heart fades out (150ms)
 */
const BASE = 24; // px — the flying box's unscaled size (same as the header icon)
const POP = { duration: 300, easing: "cubic-bezier(0.215,0.61,0.355,1)" };
const FLIGHT = { delay: 340, duration: 660, easing: "cubic-bezier(0.15,0.1,0.25,1)" };

// same glyph as the header's wishlist icon, so the landing is seamless
const HEART_PATH =
  "M12 20s-7-4.5-9.5-9A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9.5 5c-2.5 4.5-9.5 9-9.5 9Z";

const boxTransform = (r: DOMRect) =>
  `translate(${r.left}px, ${r.top}px) scale(${r.width / BASE}, ${r.height / BASE})`;

export function flyHeart(source: HTMLElement) {
  if (typeof window === "undefined") return;
  const target = document.querySelector<HTMLElement>("[data-wishlist-target]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!target || reduce) {
    window.dispatchEvent(new Event("wishlist-bump"));
    return;
  }

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();

  // flying box (moves + resizes) → heart inside it (pops + shrinks)
  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${BASE}px`,
    height: `${BASE}px`,
    zIndex: "90",
    pointerEvents: "none",
    transformOrigin: "0 0",
    transform: boxTransform(from),
    color: "#fff",
  } satisfies Partial<CSSStyleDeclaration>);
  box.innerHTML = `<svg viewBox="0 0 24 24" width="${BASE}" height="${BASE}" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" style="display:block;transform-origin:50% 50%"><path d="${HEART_PATH}"/></svg>`;
  document.body.appendChild(box);
  const heart = box.firstElementChild as SVGElement;

  // 1 — pop
  heart.animate([{ transform: "scale(1)" }, { transform: "scale(3)" }], { ...POP, fill: "forwards" });

  // 2 — flight
  box.animate([{ transform: boxTransform(from) }, { transform: boxTransform(to) }], { ...FLIGHT, fill: "forwards" });
  const flight = heart.animate([{ transform: "scale(3)" }, { transform: "scale(1)" }], { ...FLIGHT, fill: "forwards" });

  // 3 — landing: header icon bumps, flying heart dips with it and fades away
  flight.finished
    .then(() => {
      window.dispatchEvent(new Event("wishlist-bump"));
      heart.animate([{ transform: "scale(1)" }, { transform: "scale(0.8)", offset: 0.1 }, { transform: "scale(1)" }], {
        duration: 220,
        easing: "ease-out",
        fill: "forwards",
      });
      return box.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 25, duration: 150, easing: "ease-out", fill: "forwards" }).finished;
    })
    .catch(() => {})
    .finally(() => box.remove());
}
