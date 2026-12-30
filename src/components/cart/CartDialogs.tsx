"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { CartLine } from "@/lib/shopStore";
import { lineAttrs, productForLine } from "@/lib/cartLine";
import { cn, formatPrice } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* shared                                                               */

/** keeps the page still behind an open dialog (scrollbar width kept) and wires Esc */
function usePageLock(active: boolean, onEscape: () => void) {
  const escRef = useRef(onEscape);
  useEffect(() => {
    escRef.current = onEscape;
  });
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    const prev = { overflow: root.style.overflow, pad: document.body.style.paddingRight };
    root.style.overflow = "hidden";
    if (gap) document.body.style.paddingRight = `${gap}px`;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && escRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev.overflow;
      document.body.style.paddingRight = prev.pad;
      window.removeEventListener("keydown", onKey);
    };
  }, [active]);
}

/** keeps the last non-null value, so a closing dialog still has its content */
function useLast<T>(value: T | null) {
  const [last, setLast] = useState(value);
  if (value && value !== last) setLast(value);
  return value ?? last;
}

export function CloseIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}

function ItemSummary({ line, imgSizes }: { line: CartLine; imgSizes: string }) {
  const a = lineAttrs(line);
  const p = productForLine(line);
  return (
    <div className="flex">
      <div className="relative mr-5 aspect-[150/191] w-[132px] shrink-0 bg-[#efedea] desk:mr-12 desk:w-[180px]">
        <Image src={line.image} alt="" fill sizes={imgSizes} className="object-cover" style={{ objectPosition: line.pos ?? "center" }} />
      </div>
      <div className="min-w-0 flex-1">
        {p && <span className="block pb-[15px] text-[10px] leading-3 text-[#6f6f6f]">{p.sku}</span>}
        <span className="block pb-[15px] text-[20px] leading-[26px] desk:text-[24px] desk:leading-7">{line.name}</span>
        <div className="flex justify-between pb-[15px] text-[14px] leading-[18px]">
          <span>COLOR</span>
          <span className="font-light">{a.colour ?? p?.colourways[0]?.name ?? "—"}</span>
        </div>
        <div className="flex justify-between pb-[15px] text-[14px] leading-[18px]">
          <span>Size</span>
          <span className="font-light">{a.size}</span>
        </div>
        <span className="block pt-1.5 text-[18px] leading-7">{formatPrice((line.price ?? 0) * line.qty)}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* remove from cart                                                     */

/**
 * "Remove from cart" confirmation: a dark overlay with the piece's summary
 * and Remove / Leave in cart. Centred box on desktop, a sheet from the bottom
 * on phones. Shows and hides at once, like the reference.
 */
export function RemoveDialog({
  line,
  onRemove,
  onClose,
}: {
  line: CartLine | null;
  onRemove: (l: CartLine) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  usePageLock(!!line, onClose);
  useEffect(() => {
    if (line) closeRef.current?.focus({ preventScroll: true });
  }, [line]);
  if (!line) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-[rgba(17,17,17,0.8)] text-[#262626]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="remove-title"
        className="absolute bottom-0 max-h-full w-full overflow-y-auto rounded-t-lg bg-white desk:bottom-auto desk:left-1/2 desk:top-1/2 desk:w-[41.67vw] desk:-translate-x-1/2 desk:-translate-y-1/2 desk:rounded-none"
      >
        <div className="flex justify-between border-b border-[#989898]! px-6 py-4">
          <span id="remove-title" className="text-[20px] leading-[26px]">
            Remove from cart
          </span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="outline-none focus-visible:ring-1 focus-visible:ring-[#262626]">
            <CloseIcon />
          </button>
        </div>
        <div className="px-4 py-6 desk:px-[26px] desk:py-8">
          <span className="text-[16px] leading-6">Do you want to remove this product from the cart?</span>
          <div className="py-4 desk:pb-10 desk:pt-6">
            <ItemSummary line={line} imgSizes="(min-width: 1200px) 180px, 132px" />
          </div>
          <div className="flex flex-col gap-2 desk:flex-row">
            <button
              type="button"
              onClick={() => onRemove(line)}
              className="h-12 w-full border border-[#262626]! bg-white text-[12px] font-light uppercase leading-[14px] tracking-[2px] text-[#262626] transition-colors duration-150 ease-in desk:w-1/2 desk:hover:bg-[#f2f2f2]"
            >
              Remove
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-12 w-full border border-[#262626]! bg-[#262626] text-[12px] font-light uppercase leading-[14px] tracking-[2px] text-white transition-colors duration-150 ease-in desk:w-1/2 desk:hover:border-[#e5e5e5]! desk:hover:bg-[#e5e5e5] desk:hover:text-[#262626]"
            >
              Leave in cart
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* product details                                                      */

const DETAIL_TABS = ["Description", "Details", "Materials"] as const;

/**
 * "Product details" side panel: slides in from the right in 0.8s
 * (ease-in-out), full width on phones and 600px on desktop, where the page
 * behind dims. Summary on top, then Description / Details / Materials tabs.
 */
export function DetailsDrawer({ line, onClose }: { line: CartLine | null; onClose: () => void }) {
  const shown = useLast(line);
  const open = !!line;
  // mounted through the slide-out; `entered` flips a frame after mounting so
  // the panel starts off-screen and transitions in
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);
  if (open && !mounted) setMounted(true);
  const [tab, setTab] = useState(0);
  const [tabFor, setTabFor] = useState(line);
  if (line && line !== tabFor) {
    setTabFor(line);
    setTab(0);
  }
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mounted || !open) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        setEntered(true);
        closeRef.current?.focus({ preventScroll: true });
      });
    });
    return () => cancelAnimationFrame(id);
  }, [mounted, open]);
  usePageLock(mounted, onClose);

  if (!mounted || !shown) return null;
  const visible = open && entered;
  const p = productForLine(shown);
  const panels: ReactNode[] = [
    <p key="d" className="text-[18px] font-light leading-7 text-[#56575b]">
      {p ? p.story.join(" ") : "Details for this piece will be added soon."}
    </p>,
    <ul key="f" className="list-disc pl-5 text-[18px] font-light leading-7 text-[#56575b]">
      {(p?.features ?? []).map((f) => (
        <li key={f}>{f}</li>
      ))}
      {p && <li>Product code {p.sku}</li>}
    </ul>,
    <div key="m" className="flex flex-col gap-6 text-[18px] font-light leading-7 text-[#56575b]">
      <p>{p?.materials ?? "—"}</p>
      {p && <p>{p.care}</p>}
    </div>,
  ];

  return createPortal(
    <div className="fixed inset-0 z-[80] text-[#262626]">
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 hidden bg-[rgba(17,17,17,0.8)] transition-opacity duration-1000 desk:block",
          visible ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="details-title"
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && !open) {
            setMounted(false);
            setEntered(false);
          }
        }}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full flex-col bg-white transition-transform duration-[800ms] ease-in-out desk:w-[600px]",
          visible ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex shrink-0 justify-between border-b border-[#989898]! bg-[#fafafa] px-[26px] py-4">
          <h3 id="details-title" className="text-[20px] font-normal leading-[26px]">
            Product details
          </h3>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="outline-none focus-visible:ring-1 focus-visible:ring-[#262626]">
            <CloseIcon size={24} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="px-[26px] py-[23px]">
            <ItemSummary line={shown} imgSizes="(min-width: 1200px) 180px, 132px" />
          </div>
          <div className="px-[26px] pb-[26px]">
            <div role="tablist" className="flex justify-between border-b border-[#d2d2d2]!">
              {DETAIL_TABS.map((t, i) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === i}
                  onClick={() => setTab(i)}
                  className={cn(
                    "-mb-px border-b p-4 text-[14px] uppercase leading-[18px] outline-none desk:px-[30px]",
                    tab === i ? "border-[#262626]!" : "border-transparent!",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            <div role="tabpanel" className="mt-10">
              {panels[tab]}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* image viewer                                                         */

function Arrow({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg width="35" height="35" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "prev" ? "M14.5 5.5L8 12l6.5 6.5" : "M9.5 5.5L16 12l-6.5 6.5"} />
    </svg>
  );
}

/**
 * Full-screen photos of a cart piece: one frame per slide at full width (a
 * tall frame scrolls inside its slide), round prev / next buttons, a square ✕
 * in the corner. Arrow keys and swipes move between frames.
 */
export function ImageViewer({ line, onClose }: { line: CartLine | null; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [forLine, setForLine] = useState(line);
  if (line !== forLine) {
    setForLine(line);
    setIndex(0);
  }
  const closeRef = useRef<HTMLButtonElement>(null);
  const swipe = useRef<number | null>(null);
  const p = line ? productForLine(line) : undefined;
  const images = line ? (p ? [line.image, ...p.gallery.filter((g) => g !== line.image)] : [line.image]) : [];
  const last = images.length - 1;

  usePageLock(!!line, onClose);
  useEffect(() => {
    if (!line) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, last));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [line, last]);

  if (!line) return null;
  const arrowCls =
    "absolute top-1/2 z-[1] grid size-[83px] -translate-y-1/2 place-items-center rounded-full bg-white text-[#262626] transition-opacity duration-150 disabled:opacity-40";
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${line.name} photos`} className="fixed inset-0 z-[80] overflow-hidden bg-black/50">
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-0 top-0 z-[2] grid size-[60px] place-items-center bg-white text-[#262626] outline-none"
      >
        <CloseIcon />
      </button>
      <button type="button" aria-label="Previous photo" disabled={index === 0} onClick={() => setIndex(index - 1)} className={cn(arrowCls, "left-4")}>
        <Arrow dir="prev" />
      </button>
      <button
        type="button"
        aria-label="Next photo"
        disabled={index === last}
        onClick={() => setIndex(index + 1)}
        className={cn(arrowCls, "right-4 desk:right-6")}
      >
        <Arrow dir="next" />
      </button>
      <div
        className="flex h-full transition-transform duration-300 ease-[ease]"
        style={{ transform: `translateX(${-index * 100}%)` }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") swipe.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipe.current === null) return;
          const dx = e.clientX - swipe.current;
          swipe.current = null;
          if (dx < -50) setIndex((i) => Math.min(i + 1, last));
          if (dx > 50) setIndex((i) => Math.max(i - 1, 0));
        }}
      >
        {images.map((src, i) => (
          <div key={src + i} className="h-full w-full shrink-0 overflow-y-auto overscroll-contain" aria-hidden={i !== index}>
            <Image
              src={src}
              alt={i === index ? line.name : ""}
              width={1440}
              height={1920}
              sizes="100vw"
              priority={i === 0}
              className="block h-auto w-full"
              style={{ objectPosition: line.pos ?? "center" }}
            />
          </div>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Photo {index + 1} of {images.length}
      </p>
    </div>,
    document.body,
  );
}
