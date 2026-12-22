"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { LOOKS, useLookStore } from "@/lib/lookStore";
import { flyHeart } from "@/lib/flyHeart";
import { cn } from "@/lib/utils";

/**
 * Wraps the prompt bar so it can morph into the look card (and back):
 *  open  — bar fades out (300ms linear) while a frosted glass panel grows from
 *          the bar's height up to the card's height; the card content fades in
 *          a beat later.
 *  close — card content fades out fast, the glass shrinks back down to the
 *          bar, then the bar fades back in on top of it.
 */
const CARD_H = 172; // 16 pad + 76 thumbs + 16 pad + 48 buttons + 16 pad
const EASE_OUT = "cubic-bezier(0.25,1,0.5,1)"; // ease-out-quart
const EASE_FADE = "cubic-bezier(0.17,0.17,0.25,1)";

export default function PromptMorph({ children }: { children: ReactNode }) {
  const inView = useLookStore((s) => s.inView);
  const dismissed = useLookStore((s) => s.dismissed);
  const open = inView && !dismissed;

  const barRef = useRef<HTMLDivElement>(null);
  const [barH, setBarH] = useState(62);
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBarH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="relative w-full" style={{ height: barH }}>
      {/* frosted glass — grows from the bar up into the card */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 border border-[#dfdbd826]! bg-black/35 backdrop-blur-[32px]"
        style={{
          height: open ? CARD_H : barH,
          borderRadius: open ? 24 : barH / 2,
          opacity: open ? 1 : 0,
          transition: open
            ? `height 450ms ${EASE_OUT}, border-radius 450ms ${EASE_OUT}, opacity 0s`
            : `height 450ms ${EASE_OUT}, border-radius 450ms ${EASE_OUT}, opacity 200ms linear 550ms`,
        }}
      />

      {/* the prompt bar itself */}
      <div
        ref={barRef}
        className={cn("absolute inset-x-0 bottom-0", open && "pointer-events-none")}
        aria-hidden={open}
        inert={open}
        style={{
          opacity: open ? 0 : 1,
          transition: open ? "opacity 300ms linear" : "opacity 300ms linear 270ms",
        }}
      >
        {children}
      </div>

      {/* the look card content */}
      <LookCard open={open} />
    </div>
  );
}

function LookCard({ open }: { open: boolean }) {
  const index = useLookStore((s) => s.index);
  const next = useLookStore((s) => s.next);
  const dismiss = useLookStore((s) => s.dismiss);
  const look = LOOKS[index];
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const isSaved = !!saved[look.id];

  return (
    <div
      role="region"
      aria-label="Shop the look"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "absolute inset-x-0 bottom-0 flex flex-col text-white",
        !open && "pointer-events-none",
      )}
      style={{
        height: CARD_H,
        opacity: open ? 1 : 0,
        transition: open ? `opacity 360ms ${EASE_OUT} 180ms` : `opacity 80ms ${EASE_OUT}`,
      }}
    >
      {/* row 1 — product thumbnails (scrollable) + wishlist tile */}
      <div className="flex gap-2 px-4 pt-4">
        <div
          className="min-w-0 flex-1 overflow-hidden rounded-lg"
          style={{
            WebkitMaskImage: "linear-gradient(to right, #000 calc(100% - 24px), transparent)",
            maskImage: "linear-gradient(to right, #000 calc(100% - 24px), transparent)",
          }}
        >
          <div
            key={look.id}
            className="flex w-full gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {look.items.map((it) => (
              <Link
                key={it.src + it.name}
                href={it.href}
                aria-label={it.name}
                title={it.name}
                className="group/thumb relative h-[76px] w-[58px] flex-none overflow-hidden rounded-lg bg-[#efece8] sm:w-[60px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={it.src}
                  alt=""
                  draggable={false}
                  className={cn(
                    "h-full w-full object-cover transition-transform duration-500 ease-out group-hover/thumb:scale-105",
                    it.pos,
                  )}
                />
              </Link>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            if (!isSaved) flyHeart(e.currentTarget);
            setSaved((s) => ({ ...s, [look.id]: !s[look.id] }));
          }}
          aria-pressed={isSaved}
          aria-label={isSaved ? "Remove look from wishlist" : "Save look to wishlist"}
          className="group/heart relative grid h-[76px] w-[58px] flex-none place-items-center overflow-hidden rounded-lg border border-white/20! sm:w-[60px]"
        >
          <span aria-hidden className="absolute inset-0 bg-white/20 opacity-0 transition-opacity duration-300 group-hover/heart:opacity-100" />
          <HeartIcon filled={isSaved} />
        </button>
      </div>

      {/* row 2 — actions */}
      <div className="flex gap-2 p-4">
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto rounded-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Pill href="/products">Discover the look</Pill>
          <Pill onClick={next}>Other suggestions</Pill>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close the look"
          className="group/x relative grid size-12 flex-none place-items-center rounded-full"
        >
          <span aria-hidden className="absolute inset-0 rounded-full bg-[#dfdbd8] opacity-10 transition-opacity duration-300 group-hover/x:opacity-20" style={{ transitionTimingFunction: EASE_FADE }} />
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="relative">
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="6" y1="18" x2="18" y2="6" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** Frosted pill button (link or action). */
function Pill({ children, href, onClick }: { children: ReactNode; href?: string; onClick?: () => void }) {
  const cls = "group/pill relative grid h-12 flex-none place-items-center whitespace-nowrap rounded-full px-4 text-[15px]";
  const inner = (
    <>
      <span aria-hidden className="absolute inset-0 rounded-full bg-[#dfdbd8] opacity-10 transition-opacity duration-300 group-hover/pill:opacity-20" style={{ transitionTimingFunction: EASE_FADE }} />
      <span className="relative">{children}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      className="relative transition-[fill] duration-300"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
