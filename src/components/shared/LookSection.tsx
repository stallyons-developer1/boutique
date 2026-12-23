"use client";

import { useEffect, useRef } from "react";
import { LOOKS, useLookStore } from "@/lib/lookStore";
import { cn } from "@/lib/utils";

/**
 * Full-bleed "look" panel — one editorial photo filling the screen. While it is
 * on screen, the fixed bottom prompt bar (BottomPrompt) morphs into the look
 * card: product thumbnails, a wishlist tile, "Discover the look",
 * "Other suggestions" and ✕. "Other suggestions" opens the look's lead product
 * in the product sections right below (LookProductSections).
 */
export default function LookSection() {
  const ref = useRef<HTMLElement>(null);
  const index = useLookStore((s) => s.index);
  const setInView = useLookStore((s) => s.setLookInView);

  // the card shows while most of this panel is on screen
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio >= 0.6), {
      threshold: [0, 0.6, 1],
    });
    io.observe(el);
    return () => {
      io.disconnect();
      setInView(false);
    };
  }, [setInView]);

  return (
    <section
      ref={ref}
      id="the-look"
      aria-label="The look"
      className="snap-start relative h-svh min-h-[560px] w-full overflow-hidden bg-[#1a1714]"
    >
      {LOOKS.map((look, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={look.id}
          src={look.image}
          alt={i === index ? look.alt : ""}
          aria-hidden={i !== index}
          draggable={false}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out",
            i === index ? "opacity-100" : "opacity-0",
          )}
          style={{ objectPosition: look.imagePos }}
        />
      ))}
    </section>
  );
}
