"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

// slide timings of the reference's side drawer (enter 300ms decelerate,
// leave 200ms accelerate; the overlay fades along with it)
const ENTER = { duration: 300, easing: "cubic-bezier(0, 0, 0.2, 1)", fill: "both" as const };
const LEAVE = { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "both" as const };

/**
 * Right-hand side drawer: a black/48 overlay and a white panel that slides in
 * from the right edge (full width on phones, half the screen from md, 45% from
 * xl). Closes on the ✕, a click on the overlay or Esc; the page behind can't
 * scroll while it is open.
 */
export default function Drawer({
  open,
  onClose,
  label,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  // stay mounted through the leave animation
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!mounted || !panel || !overlay) return;
    if (open) {
      panel.animate([{ transform: "translateX(100%)" }, { transform: "translateX(0)" }], ENTER);
      overlay.animate([{ opacity: 0 }, { opacity: 1 }], ENTER);
      closeRef.current?.focus({ preventScroll: true });
    } else {
      overlay.animate([{ opacity: 1 }, { opacity: 0 }], LEAVE);
      const out = panel.animate([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], LEAVE);
      out.onfinish = () => setMounted(false);
    }
  }, [open, mounted]);

  // lock the page (keeping the scrollbar's width so nothing shifts) + Esc
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    const prev = { overflow: root.style.overflow, pad: document.body.style.paddingRight };
    root.style.overflow = "hidden";
    if (gap) document.body.style.paddingRight = `${gap}px`;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev.overflow;
      document.body.style.paddingRight = prev.pad;
      window.removeEventListener("keydown", onKey);
    };
  }, [mounted]);

  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={label}>
      <div ref={overlayRef} className="absolute inset-0 bg-black/48" onClick={onClose} />
      <div
        ref={panelRef}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full flex-row-reverse bg-white pb-[50px] pl-6 pr-4 pt-[30px] text-[#1a202c] md:max-w-[50%] md:px-6 xl:max-w-[45%] xl:pb-[60px] xl:pl-[60px] xl:pr-10",
          className,
        )}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-1 mt-1 grid size-8 shrink-0 place-items-center self-start text-[#262626] outline-none focus-visible:ring-1 focus-visible:ring-[#262626]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <div className="pdp-scroll min-w-0 flex-1 overflow-y-auto overscroll-contain pr-4 xl:pr-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Underlined tab row used in the drawer and the recommendations. */
export function TabRow({
  tabs,
  active,
  onChange,
  className,
  tabClassName,
}: {
  tabs: string[];
  active: number;
  onChange: (i: number) => void;
  className?: string;
  tabClassName?: string;
}) {
  return (
    <div role="tablist" className={cn("flex", className)}>
      {tabs.map((t, i) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={i === active}
          onClick={() => onChange(i)}
          className={cn(
            "whitespace-nowrap border-b pb-[15px] pr-[5px] pt-[14px] text-[16px] font-normal leading-[17px] tracking-[0.05em] text-[#262626] outline-none transition-[border-color,color] duration-200",
            i === active ? "border-[#262626]!" : "border-[#d2d2d2]! hover:border-[#9a9a9a]!",
            tabClassName,
          )}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
