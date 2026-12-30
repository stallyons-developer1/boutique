"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import { cn, formatPrice, posOf } from "@/lib/utils";
import WishButton, { QuickAddButton } from "@/components/shared/WishButton";
import { TabRow } from "@/components/pdp/Drawer";

export type RecGroup = { title: string; items: CatalogProduct[] };

/**
 * "You may also be interested in" / "Complete the look".
 * Desktop: one tab row and a free-scrolling strip of 4.2 tiles (horizontal
 * trackpad swipes, or drag with the mouse and let go to glide).
 * Phones: each group is its own carousel with a centred, underlined title
 * between prev / next arrows.
 */
export default function Recommendations({ groups }: { groups: RecGroup[] }) {
  const [tab, setTab] = useState(0);
  return (
    <section aria-label="Recommendations" className="text-[#1a202c]">
      {/* desktop */}
      <div className="hidden md:block">
        <TabRow
          tabs={groups.map((g) => g.title)}
          active={tab}
          onChange={setTab}
          className="gap-6 pb-[50px] pl-[60px]"
        />
        <Strip key={tab} items={groups[tab].items} className="pl-[60px] [--per:4.2] [--gap:20px]" />
      </div>

      {/* phones: a carousel per group (complete-the-look first) */}
      <div className="flex flex-col gap-[50px] md:hidden">
        {[...groups].reverse().map((g) => (
          <MobileCarousel key={g.title} group={g} />
        ))}
      </div>
    </section>
  );
}

function MobileCarousel({ group }: { group: RecGroup }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = ref.current!;
    const onScroll = () =>
      setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 });
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  const step = (dir: 1 | -1) => {
    const el = ref.current!;
    const tile = el.firstElementChild as HTMLElement | null;
    el.scrollBy({ left: dir * ((tile?.offsetWidth ?? el.clientWidth) + 10), behavior: "smooth" });
  };
  const arrow = (dir: 1 | -1, disabled: boolean) => (
    <button
      type="button"
      aria-label={dir < 0 ? "Previous" : "Next"}
      disabled={disabled}
      onClick={() => step(dir)}
      className="grid size-8 place-items-center text-[#262626] transition-colors duration-200 disabled:text-[#c4c4c4]"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
        <path d={dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
      </svg>
    </button>
  );
  return (
    <div>
      <div className="flex items-center justify-between px-[10px] pb-6">
        {arrow(-1, edge.start)}
        <h2 className="border-b border-[#262626]! px-1 pb-[14px] pt-[14px] text-center text-[16px] font-normal leading-[17px] tracking-[0.05em]">
          {group.title}
        </h2>
        {arrow(1, edge.end)}
      </div>
      <div
        ref={ref}
        className="pdp-noscroll flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-[18px] px-[18px]"
      >
        {group.items.map((p) => (
          <Tile key={p.slug} p={p} className="w-[calc(100vw-36px)] shrink-0 snap-start" />
        ))}
      </div>
    </div>
  );
}

/** Free-scroll strip with mouse drag + glide (momentum), like a free-mode carousel. */
function Strip({ items, className }: { items: CatalogProduct[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let down = false;
    let moved = false;
    let lastX = 0;
    let lastT = 0;
    let v = 0;
    let raf = 0;
    const stop = () => cancelAnimationFrame(raf);
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      stop();
      down = true;
      moved = false;
      lastX = e.clientX;
      lastT = performance.now();
      v = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - lastX;
      if (!moved && Math.abs(dx) < 4) return;
      if (!moved) {
        moved = true;
        el.setPointerCapture(e.pointerId);
        el.style.cursor = "grabbing";
      }
      const now = performance.now();
      el.scrollLeft -= dx;
      v = (-dx / Math.max(now - lastT, 1)) * 0.6 + v * 0.4;
      lastX = e.clientX;
      lastT = now;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      el.style.cursor = "";
      if (!moved) return;
      // glide: velocity decays (momentum ratio ≈ 0.4)
      let vel = v * 16;
      const tick = () => {
        vel *= 0.92;
        el.scrollLeft += vel;
        if (Math.abs(vel) > 0.3) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    // a drag must not open the tile underneath
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", stop, { passive: true });
    return () => {
      stop();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", stop);
    };
  }, []);
  return (
    <div
      ref={ref}
      className={cn(
        "pdp-noscroll grid select-none auto-cols-[calc((100%-var(--gap)*4)/var(--per))] grid-flow-col gap-[var(--gap)] overflow-x-auto overscroll-x-contain",
        className,
      )}
      onDragStart={(e) => e.preventDefault()}
    >
      {items.map((p) => (
        <Tile key={p.slug} p={p} />
      ))}
    </div>
  );
}

function Tile({ p, className }: { p: CatalogProduct; className?: string }) {
  const href = `/products/${p.slug}`;
  const item = { id: `p-${p.slug}`, name: p.name, image: p.image, pos: posOf(p.imagePos), price: p.price, href };
  const colours = p.colourways.length;
  return (
    <div className={cn("group/tile relative w-full", className)}>
      <div className="relative">
        <Link href={href} aria-label={p.name} className="relative block aspect-[310/394] overflow-hidden bg-[#e8e8e6]" draggable={false}>
          <Image src={p.gallery[0]} alt="" fill sizes="(min-width: 768px) 22vw, 92vw" className={cn("object-cover", p.imagePos ?? "object-top")} draggable={false} />
          {/* second frame shows on hover (mouse only) */}
          <Image
            src={p.gallery[1]}
            alt=""
            fill
            sizes="(min-width: 768px) 22vw, 92vw"
            className={cn("object-cover opacity-0 [@media(hover:hover)]:group-hover/tile:opacity-100", p.imagePos ?? "object-top")}
            draggable={false}
          />
        </Link>
        {p.tag && (
          <span className="absolute left-2 top-2 z-[1] rounded-full bg-white px-2 py-1 text-[11px] uppercase leading-[13px] tracking-[2px] text-[#262626] lg:left-4 lg:top-4">
            {p.tag === "New" ? "New in" : "Sale"}
          </span>
        )}
        <WishButton
          item={item}
          className="absolute right-2 top-2 z-[1] grid size-9 place-items-center rounded-full bg-white/70 text-[#262626] transition-colors duration-150 ease-in-out lg:right-4 lg:top-4"
          iconClassName="size-[17px]"
        />
      </div>
      <div className="mt-[14px] flex items-start justify-between gap-3">
        <Link href={href} className="flex min-w-0 flex-col" draggable={false}>
          <p className="text-[16px] font-normal leading-5 tracking-[0.05em]">{p.name}</p>
          <p className="mt-[6px] text-[14px] font-light leading-[17px] tracking-[0.05em]">{formatPrice(p.price)}</p>
          {colours > 1 && (
            <p className="mt-1 text-[11px] uppercase leading-[14px] tracking-[2px] text-[#6f6f6f]">{colours} colors</p>
          )}
        </Link>
        <QuickAddButton item={item} className="grid size-5 shrink-0 place-items-center text-[#1a202c]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
            <path d="M12 4v16M4 12h16" />
          </svg>
        </QuickAddButton>
      </div>
    </div>
  );
}
