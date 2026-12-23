"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { LOOKS, useLookStore, zoneOf } from "@/lib/lookStore";
import { getLookProduct, lookShopItem, type LookProduct } from "@/lib/lookProducts";
import { useShop } from "@/lib/shopStore";
import { flyHeart } from "@/lib/flyHeart";
import { cn, formatPrice } from "@/lib/utils";

/**
 * Wraps the prompt bar so it can morph into the look card (and back):
 *  open  — bar fades out (300ms linear) while a frosted glass panel grows from
 *          the bar's height up to the card's height; the card content fades in
 *          a beat later.
 *  close — card content fades out fast, the glass shrinks back down to the
 *          bar, then the bar fades back in on top of it.
 *
 * Which card shows depends on the zone: the look card over the look section,
 * the product card over the product sections opened under it. Switching zones
 * cross-fades the content inside the same glass. The product card shrinks to a
 * 64px bar while the page scrolls down (store.compact) and grows back on the
 * way up.
 */
const CARD_H = 172; // 16 pad + 76 thumbs + 16 pad + 48 buttons + 16 pad
const COMPACT_H = 64;
const EASE_OUT = "cubic-bezier(0.25,1,0.5,1)"; // ease-out-quart
const EASE_FADE = "cubic-bezier(0.17,0.17,0.25,1)";

export default function PromptMorph({ children }: { children: ReactNode }) {
  const zone = useLookStore(zoneOf);
  const dismissed = useLookStore((s) => s.dismissed);
  const compact = useLookStore((s) => s.compact);
  const open = zone !== null && !dismissed;
  const glassH = zone === "product" && compact ? COMPACT_H : CARD_H;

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
          height: open ? glassH : barH,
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

      {/* card content — look or product, cross-faded inside the same glass */}
      <LookCard open={open && zone === "look"} />
      <ProductLayer open={open && zone === "product"} height={glassH} compact={compact} />
    </div>
  );
}

function LookCard({ open }: { open: boolean }) {
  const index = useLookStore((s) => s.index);
  const openProduct = useLookStore((s) => s.openProduct);
  const dismiss = useLookStore((s) => s.dismiss);
  const look = LOOKS[index];
  const lookItem = { id: `look:${look.id}`, name: `The look — ${look.items[0].name}`, image: look.image, pos: look.imagePos, href: "/" };
  const isSaved = useShop((s) => s.wishlist.some((w) => w.id === lookItem.id));
  const toggleWish = useShop((s) => s.toggleWish);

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
                <Image
                  src={it.src}
                  alt=""
                  draggable={false}
                  fill
                  sizes="60px"
                  className={cn(
                    "object-cover transition-transform duration-500 ease-out group-hover/thumb:scale-105",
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
            toggleWish(lookItem);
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
        {/* scrolls sideways when the pills don't fit (phones); the right edge
            fades so the cut-off pill reads as "more this way" */}
        <div
          className="flex min-w-0 flex-1 gap-2 overflow-x-auto rounded-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            WebkitMaskImage: "linear-gradient(to right, #000 calc(100% - 20px), transparent)",
            maskImage: "linear-gradient(to right, #000 calc(100% - 20px), transparent)",
          }}
        >
          <Pill href="/products">Discover the look</Pill>
          <Pill onClick={() => openProduct(look.lead)}>Other suggestions</Pill>
        </div>
        <CloseBtn label="Close the look" onClick={dismiss} />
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

/* ---------- product card ----------
   Big (172px): thumbnail, name, price, colour, ♡ / Add to cart, Select size, ✕.
   Compact (64px, while scrolling down): Add to cart, name + price, ✕.
   Above it: "Materials" and "How to Style" pills; each opens a frosted note
   in their place (so does "Select size", with the size chips). */

const SIZES = ["XS", "S", "M", "L", "XL"];
type Note = "materials" | "style" | "size" | null;

function ProductLayer({ open, height, compact }: { open: boolean; height: number; compact: boolean }) {
  const product = getLookProduct(useLookStore((s) => s.productId));
  return (
    <div
      role="region"
      aria-label="Product"
      aria-hidden={!open}
      inert={!open}
      className={cn("absolute inset-x-0 bottom-0 text-white", !open && "pointer-events-none")}
      style={{
        opacity: open ? 1 : 0,
        transition: open ? `opacity 360ms ${EASE_OUT} 180ms` : `opacity 80ms ${EASE_OUT}`,
      }}
    >
      {product && <ProductCard key={product.id} product={product} height={height} compact={compact} />}
    </div>
  );
}

function ProductCard({ product, height, compact }: { product: LookProduct; height: number; compact: boolean }) {
  const dismiss = useLookStore((s) => s.dismiss);
  const saved = useShop((s) => s.wishlist.some((w) => w.id === product.id));
  const toggleWish = useShop((s) => s.toggleWish);
  const addLine = useShop((s) => s.addToCart);
  const [note, setNote] = useState<Note>(null);
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const toggle = (n: Exclude<Note, null>) => setNote((cur) => (cur === n ? null : n));

  const addToCart = () => {
    if (!size) {
      setNote("size");
      return;
    }
    addLine(lookShopItem(product), size);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };
  const price = formatPrice(product.price);
  const addBtn = <AddToCart onClick={addToCart} added={added} />;

  return (
    <>
      {/* pills / note — ride on top of the card */}
      <div className="absolute inset-x-0" style={{ bottom: height + 10, transition: `bottom 450ms ${EASE_OUT}` }}>
        {note ? (
          <NotePanel
            title={note === "materials" ? "Materials" : note === "style" ? "How to Style" : "Select size"}
            onClose={() => setNote(null)}
          >
            {note === "materials" && product.materials.map((m) => <p key={m}>{m}</p>)}
            {note === "style" && <p>{product.howToStyle}</p>}
            {note === "size" && (
              <div className="flex flex-wrap gap-2">
                {SIZES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={size === s}
                    onClick={() => {
                      setSize(s);
                      setNote(null);
                    }}
                    className={cn(
                      "h-10 min-w-12 rounded-full px-4 text-[15px] transition-colors duration-300",
                      size === s ? "bg-white text-[#303030]" : "bg-[#dfdbd8]/10 hover:bg-[#dfdbd8]/20",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </NotePanel>
        ) : (
          <div className="flex gap-3">
            <UpperPill onClick={() => toggle("materials")}>Materials</UpperPill>
            <UpperPill onClick={() => toggle("style")}>How to Style</UpperPill>
          </div>
        )}
      </div>

      {/* card body, clipped to the glass */}
      <div className="relative overflow-hidden rounded-3xl" style={{ height, transition: `height 450ms ${EASE_OUT}` }}>
        {/* big */}
        <div
          inert={compact}
          aria-hidden={compact}
          className="absolute inset-x-0 bottom-0 flex flex-col"
          style={{
            height: CARD_H,
            opacity: compact ? 0 : 1,
            transition: compact ? "opacity 200ms linear" : `opacity 300ms ${EASE_OUT} 100ms`,
          }}
        >
          <div className="flex items-start gap-4 px-4 pt-4">
            <div className="relative h-[76px] w-[60px] flex-none overflow-hidden rounded-lg bg-[#efece8]">
              <Image
                src={product.gallery[0].src}
                alt=""
                draggable={false}
                fill
                sizes="60px"
                className="object-cover"
                style={{ objectPosition: product.gallery[0].pos }}
              />
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-[1fr_auto] gap-x-4 gap-y-2">
              <h3 className="truncate text-[18px] font-light leading-6">{product.name}</h3>
              <button
                type="button"
                onClick={(e) => {
                  if (!saved) flyHeart(e.currentTarget);
                  toggleWish(lookShopItem(product));
                }}
                aria-pressed={saved}
                aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                className="group/h relative -m-3 grid size-12 place-items-center rounded-full"
              >
                <span aria-hidden className="absolute inset-0 rounded-full bg-[#dfdbd8] opacity-0 transition-opacity duration-300 group-hover/h:opacity-10" />
                <HeartIcon filled={saved} />
              </button>
              <p className="col-span-2 text-[13px] leading-[15px]">{price}</p>
              <p className="col-span-2 text-[13px] font-light leading-[18px]">
                {product.colour}
                {size && <span className="text-white/60"> · Size {size}</span>}
              </p>
            </div>
          </div>
          <div className="mt-auto flex gap-2 p-4">
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto rounded-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {addBtn}
              <Pill onClick={() => toggle("size")}>{size ? `Size ${size}` : "Select size"}</Pill>
            </div>
            <CloseBtn label="Close product card" onClick={dismiss} />
          </div>
        </div>

        {/* compact */}
        <div
          inert={!compact}
          aria-hidden={!compact}
          className="absolute inset-x-0 bottom-0 flex h-16 items-center gap-2 p-2"
          style={{
            opacity: compact ? 1 : 0,
            transition: compact ? `opacity 300ms ${EASE_OUT}` : "opacity 150ms linear",
          }}
        >
          {addBtn}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-[15px] font-light leading-[18px]">{product.name}</span>
            <span className="text-[13px] leading-[15px]">{price}</span>
          </div>
          <CloseBtn label="Close product card" onClick={dismiss} />
        </div>
      </div>
    </>
  );
}

function AddToCart({ onClick, added }: { onClick: () => void; added: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group/add relative grid h-12 flex-none place-items-center whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-light text-[#303030] transition-colors duration-300 hover:bg-[#ece8e3]"
    >
      {added ? "Added ✓" : "Add to cart"}
    </button>
  );
}

/** Small frosted pill that sits above the product card. */
function UpperPill({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group/up relative grid h-10 place-items-center rounded-[20px] text-white">
      <span aria-hidden className="absolute inset-0 rounded-[inherit] border border-[#dfdbd826]! bg-black/35 backdrop-blur-2xl" />
      <span aria-hidden className="absolute inset-0 rounded-[inherit] bg-white/15 opacity-0 transition-opacity duration-300 ease-linear group-hover/up:opacity-100" />
      <span className="relative flex items-center gap-2 px-3.5">
        <span className="pt-[0.2em] text-[12px] uppercase leading-[14px]">{children}</span>
        <PlusIcon className="-mr-2" />
      </span>
    </button>
  );
}

/** Frosted note that replaces the pills (Materials / How to Style / sizes). */
function NotePanel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="relative w-full animate-[note-in_300ms_cubic-bezier(0.25,1,0.5,1)] rounded-xl text-white">
      <div aria-hidden className="absolute inset-0 rounded-xl border border-[#dfdbd826]! bg-black/35 backdrop-blur-2xl" />
      <div className="relative">
        <button type="button" onClick={onClose} aria-expanded className="flex w-full items-center justify-between gap-3 px-4 pt-4">
          <h3 className="pt-[0.2em] text-[12px] uppercase leading-[14px]">{title}</h3>
          <PlusIcon minus className="-mr-2" />
        </button>
        <div className="px-4 pb-4">
          <div className="flex max-h-[40svh] flex-col gap-4 overflow-y-auto pt-4 text-[15px] font-light leading-[18px]">{children}</div>
        </div>
      </div>
    </div>
  );
}

function CloseBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="group/x relative grid size-12 flex-none place-items-center rounded-full">
      <span aria-hidden className="absolute inset-0 rounded-full bg-[#dfdbd8] opacity-10 transition-opacity duration-300 group-hover/x:opacity-20" style={{ transitionTimingFunction: EASE_FADE }} />
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="relative">
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="6" y1="18" x2="18" y2="6" />
      </svg>
    </button>
  );
}

function PlusIcon({ minus, className }: { minus?: boolean; className?: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden className={className}>
      <line x1="8.5" y1="12" x2="15.5" y2="12" />
      {!minus && <line x1="12" y1="8.5" x2="12" y2="15.5" />}
    </svg>
  );
}
