"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import { useShop } from "@/lib/shopStore";
import { cn, formatPrice, posOf } from "@/lib/utils";

/**
 * "You may also be interested in" under the cart: a serif title, a pale blue
 * band behind the top of the tiles and a 3-column grid on desktop; on phones
 * one tile at a time with prev / next arrows beside the title.
 */
export default function Suggested({ items }: { items: CatalogProduct[] }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ start: true, end: items.length < 2 });

  const sync = () => {
    const el = rowRef.current;
    if (!el) return;
    setAt({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
  };
  const step = (dir: 1 | -1) => {
    const el = rowRef.current;
    el?.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  if (!items.length) return null;
  const arrow = "grid size-6 place-items-center text-[#262626] disabled:text-[#989898]";
  return (
    <section aria-labelledby="suggested-title" className="mt-10 text-[#262626]">
      <div className="mb-8 flex items-center justify-between px-4 desk:pl-28 desk:pr-0">
        <h2 id="suggested-title" className="font-serif text-[28px] font-light leading-[34px] desk:text-[46px] desk:leading-[52px]">
          You may also be interested in
        </h2>
        <div className="flex shrink-0 gap-[15px] pl-4 md:hidden">
          <button type="button" aria-label="Previous products" disabled={at.start} onClick={() => step(-1)} className={arrow}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 4l-8 8 8 8" />
            </svg>
          </button>
          <button type="button" aria-label="Next products" disabled={at.end} onClick={() => step(1)} className={arrow}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 4l8 8-8 8" />
            </svg>
          </button>
        </div>
      </div>

      <div className="relative pt-20 md:pt-[95px]">
        <div className="absolute inset-x-0 top-0 h-[360px] bg-[#c6d2dc] md:h-[389px]" aria-hidden />
        <div
          ref={rowRef}
          onScroll={sync}
          className="pdp-noscroll relative flex snap-x snap-mandatory overflow-x-auto md:grid md:snap-none md:grid-cols-3 md:overflow-visible"
        >
          {items.map((p) => (
            <div key={p.slug} className="w-full shrink-0 snap-start px-4 md:pb-10 md:pl-8 md:pr-[36.5px]">
              <Tile p={p} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * A suggested piece. The "+" lays a size (and colour) picker over the bottom
 * of the photo with ADD TO CART; picking nothing first shows a red hint.
 */
function Tile({ p }: { p: CatalogProduct }) {
  const href = `/products/${p.slug}`;
  const addToCart = useShop((s) => s.addToCart);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 ? p.sizes[0] : null);
  const [colour, setColour] = useState(0);
  const [hint, setHint] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const many = p.colourways.length > 1;

  // a click anywhere else closes the picker
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const add = () => {
    if (!size) {
      setHint(true);
      return;
    }
    const item = { id: `p-${p.slug}`, name: p.name, image: p.image, pos: posOf(p.imagePos), price: p.price, href };
    addToCart(item, many ? `${p.colourways[colour].name} / ${size}` : size);
    setOpen(false);
    setHint(false);
  };

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Link href={href} aria-label={p.name} className="relative block aspect-[407/517] overflow-hidden bg-[#e8e8e6]">
          <Image src={p.image} alt="" fill sizes="(min-width: 768px) 30vw, 92vw" className={cn("object-cover", p.imagePos ?? "object-top")} />
        </Link>
        <div
          className={cn(
            "absolute inset-x-0 bottom-0 z-[2] bg-white/90 px-4 pb-8 pt-[17px]",
            open ? "visible opacity-100" : "invisible opacity-0",
          )}
          aria-hidden={!open}
        >
          {many && (
            <div className="pb-4">
              <span className="text-[16px] leading-5 tracking-[0.8px]">Color</span>
              <ul className="pdp-noscroll flex gap-[5px] overflow-x-auto pt-[15px]">
                {p.colourways.map((c, i) => (
                  <li key={c.name} className="w-[75px] shrink-0">
                    <button type="button" tabIndex={open ? 0 : -1} onClick={() => setColour(i)} className="flex w-full flex-col items-center gap-[3px]">
                      <span
                        className={cn("size-6 rounded-full border p-[3px]", i === colour ? "border-[#d2d2d2]!" : "border-transparent!")}
                      >
                        <span className="block size-full rounded-full" style={{ background: c.hex }} />
                      </span>
                      <span className="text-center text-[12px] leading-[14px] tracking-[0.6px]">{c.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <span className="mb-4 block text-[16px] leading-5 tracking-[0.8px]">Select size</span>
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {p.sizes.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  tabIndex={open ? 0 : -1}
                  aria-pressed={size === s}
                  onClick={() => {
                    setSize(s);
                    setHint(false);
                  }}
                  className={cn(
                    "border p-[5px] text-[12px] tracking-[3px] text-[#262626] lg:hover:border-[#262626]!",
                    size === s ? "border-[#262626]!" : "border-transparent!",
                  )}
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
          <div className="relative mt-8 h-px w-full bg-[#e5e5e5]">
            {hint && (
              <span role="alert" className="absolute inset-x-0 -top-6 text-center text-[12px] tracking-[0.48px] text-[#922222]">
                Please select a size
              </span>
            )}
          </div>
          <div className="pt-[15px]">
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={add}
              className="flex h-[42px] w-full items-center justify-center bg-[#262626] text-[12px] font-light uppercase tracking-[2.4px] text-white transition-colors duration-150 ease-in lg:hover:bg-[#e5e5e5] lg:hover:text-[#262626]"
            >
              Add to cart
            </button>
          </div>
        </div>
      </div>
      <div className="relative pt-2">
        <Link href={href} className="block pr-10 tracking-[0.7px]">
          <span className="block text-[16px] leading-6">{p.name}</span>
          <span className="block text-[14px] font-light leading-6">{formatPrice(p.price)}</span>
        </Link>
        {p.colourways.length > 1 && (
          <span className="block text-[14px] uppercase leading-[17px] tracking-[0.7px] text-[#6f6f6f]">{p.colourways.length} colors</span>
        )}
        <button
          type="button"
          aria-label={open ? `Close sizes for ${p.name}` : `Choose a size for ${p.name}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="absolute right-0 top-[5px] grid h-[33px] w-[30px] place-items-center text-[#262626]"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            className={cn("transition-transform duration-200", open && "rotate-45")}
          >
            <path d="M12 4v16M4 12h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
