"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { getLookProduct, lookShopItem, LOOK_PRODUCTS, type LookProduct, type Shot } from "@/lib/lookProducts";
import { useShop } from "@/lib/shopStore";
import { useLookStore } from "@/lib/lookStore";
import { glideTo } from "@/lib/glideTo";
import { flyHeart } from "@/lib/flyHeart";
import { cn } from "@/lib/utils";

/**
 * Product sections that open right under the look section when the look
 * card's "Other suggestions" is pressed:
 *
 *  1. Gallery — a sticky, full-height row of photos. Scrolling down moves the
 *     row sideways (no smoothing, ~2.7px across per 1px down) until the last
 *     photo is reached. On touch / small screens the photos simply stack.
 *  2. Description — dashed box with the description + SKU and a Details
 *     accordion.
 *  3. Other suggestions — full-bleed row of product cards (horizontal scroll
 *     with snap + prev/next); a card opens that product in the gallery.
 *
 * Opening: sections mount, ~320ms later the page glides down to the gallery
 * (900ms ease-out) while "Back" fades in. Back: the button fades out (400ms),
 * the page glides back to the look (700ms), then the sections are removed.
 * While they are on screen the bottom bar shows the product card (see
 * PromptMorph); it goes compact while scrolling down and comes back after
 * ~75px of scrolling up.
 */
const SPEED = 2.73; // px of sideways travel per px scrolled
const OPEN_DELAY = 320;
const OPEN_MS = 900;
const BACK_FADE_MS = 400;
const BACK_MS = 700;
const UP_TO_EXPAND = 75; // px scrolled up before the compact card grows back
const EASE_OUT = "cubic-bezier(0.25,1,0.5,1)";

export default function LookProductSections() {
  const productId = useLookStore((s) => s.productId);
  const openSeq = useLookStore((s) => s.openSeq);
  const setProductInView = useLookStore((s) => s.setProductInView);
  const setCompact = useLookStore((s) => s.setCompact);
  const closeProduct = useLookStore((s) => s.closeProduct);
  const product = getLookProduct(productId);

  const wrapRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLElement>(null);
  const [backShown, setBackShown] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // glide down to the gallery every time a product is opened
  useEffect(() => {
    if (!productId) return;
    const t = window.setTimeout(() => {
      const g = galleryRef.current;
      if (g) glideTo(window.scrollY + g.getBoundingClientRect().top, OPEN_MS);
    }, OPEN_DELAY);
    return () => window.clearTimeout(t);
  }, [productId, openSeq]);

  // zone + Back visibility from the scroll position; compact card from the
  // user's own scrolling direction (wheel / touch), so scroll-snap settling
  // back by a few px doesn't count as "scrolling up"
  useEffect(() => {
    if (!productId) return;
    let raf = 0;
    let inView = false;
    let upAcc = 0;
    const deepEnough = () => {
      const g = galleryRef.current;
      return !!g && -g.getBoundingClientRect().top >= window.innerHeight * 0.39;
    };
    const update = () => {
      raf = 0;
      const wrap = wrapRef.current;
      if (!wrap) return;
      const vh = window.innerHeight;
      const w = wrap.getBoundingClientRect();
      inView = w.top <= vh * 0.4 && w.bottom >= vh * 0.6;
      setProductInView(inView);
      setBackShown(w.top < vh * 0.6 && w.bottom > vh * 0.4);
      if (!inView || !deepEnough()) {
        upAcc = 0;
        setCompact(false);
      }
    };
    const intent = (dy: number) => {
      if (!inView || !deepEnough() || dy === 0) return;
      if (dy > 0) {
        upAcc = 0;
        setCompact(true);
      } else {
        upAcc -= dy;
        if (upAcc >= UP_TO_EXPAND) setCompact(false);
      }
    };
    let touchY = 0;
    const onWheel = (e: WheelEvent) => intent(e.deltaY);
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0].clientY);
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      intent(touchY - y);
      touchY = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      setProductInView(false);
    };
  }, [productId, setProductInView, setCompact]);

  const goBack = useCallback(async () => {
    if (leaving) return;
    setLeaving(true);
    await new Promise((r) => setTimeout(r, BACK_FADE_MS));
    const look = document.getElementById("the-look");
    if (look) await glideTo(window.scrollY + look.getBoundingClientRect().top, BACK_MS);
    closeProduct();
    setLeaving(false);
  }, [leaving, closeProduct]);

  if (!product) return null;
  const showBack = backShown && !leaving;

  return (
    <div ref={wrapRef}>
      <Gallery key={`g-${product.id}`} product={product} sectionRef={galleryRef} />
      <Description key={`d-${product.id}`} product={product} />
      <Suggestions currentId={product.id} />

      {/* Back — fixed under the menu button */}
      <button
        type="button"
        onClick={goBack}
        aria-hidden={!showBack}
        tabIndex={showBack ? 0 : -1}
        className={cn(
          "group/back fixed left-6 top-24 z-[55] grid h-10 place-items-center overflow-hidden rounded-full backdrop-blur-md sm:left-12 sm:top-28",
          !showBack && "pointer-events-none",
        )}
        style={{
          opacity: showBack ? 1 : 0,
          transition: `opacity ${showBack ? 300 : BACK_FADE_MS}ms ${EASE_OUT}`,
        }}
      >
        <span aria-hidden className="absolute inset-0 rounded-full bg-[#faf8f6] opacity-30 transition-opacity duration-300 group-hover/back:opacity-60" />
        <span className="relative flex items-center gap-2 py-2 pl-2 pr-4 text-[15px] leading-6 text-[#303030]">
          {/* caret slides out left while a second one slides in */}
          <span aria-hidden className="relative grid size-6 overflow-hidden">
            <Caret className="col-start-1 row-start-1 transition-transform duration-300 group-hover/back:-translate-x-full" />
            <Caret className="col-start-1 row-start-1 translate-x-full transition-transform duration-300 group-hover/back:translate-x-0" />
          </span>
          Back
        </span>
      </button>
    </div>
  );
}

/* ---------- 1. gallery ---------- */

function Gallery({ product, sectionRef }: { product: LookProduct; sectionRef: React.RefObject<HTMLElement | null> }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [horizontal, setHorizontal] = useState(false);
  const [height, setHeight] = useState<number | null>(null);

  // sideways scrolling only with a mouse/trackpad on large screens
  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    const read = () => setHorizontal(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);

  // section height = one screen + the sideways distance / SPEED
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!horizontal || !track) {
      setHeight(null);
      return;
    }
    const measure = () => {
      const travel = Math.max(0, track.scrollWidth - window.innerWidth);
      setHeight(window.innerHeight + travel / SPEED);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [horizontal]);

  // scroll → sideways translate (direct, no easing — like the reference)
  useEffect(() => {
    const track = trackRef.current, sec = sectionRef.current;
    if (!horizontal || !track || !sec) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const travel = Math.max(0, track.scrollWidth - window.innerWidth);
      const range = sec.offsetHeight - window.innerHeight;
      const p = range > 0 ? Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / range)) : 0;
      track.style.transform = `translate3d(${-p * travel}px,0,0)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      track.style.transform = "";
    };
  }, [horizontal, height, sectionRef]);

  return (
    <section
      ref={sectionRef}
      aria-label={`${product.name} — photos`}
      className="snap-start relative w-full bg-background"
      style={horizontal && height ? { height } : undefined}
    >
      <div className={cn("w-full", horizontal && "sticky top-0 h-svh overflow-hidden")}>
        <div
          ref={trackRef}
          className={cn(
            "gap-1",
            horizontal ? "flex h-full w-max will-change-transform" : "grid grid-cols-1 landscape:grid-cols-2",
          )}
        >
          {product.gallery.map((shot, i) => (
            <figure
              key={i}
              className={cn(
                "relative shrink-0 overflow-hidden bg-[#e9e4dc]",
                horizontal ? "aspect-[4/5] h-full" : "aspect-[4/5] w-full",
              )}
            >
              <ShotImg
                shot={shot}
                alt={i === 0 ? product.name : ""}
                eager={i < 2}
                sizes={zoomSizes(shot.zoom ?? 1, horizontal)}
              />
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/** `vw`/`vh` = the box's displayed width; a zoomed crop needs `zoom`× the pixels. */
function ShotImg({
  shot,
  alt,
  eager,
  className,
  sizes,
  quality,
}: {
  shot: Shot;
  alt: string;
  eager?: boolean;
  className?: string;
  sizes: string;
  quality?: number;
}) {
  return (
    <Image
      src={shot.src}
      alt={alt}
      draggable={false}
      fill
      sizes={sizes}
      quality={quality}
      loading={eager ? "eager" : "lazy"}
      className={cn("object-cover", className)}
      style={{
        objectPosition: shot.pos,
        transform: shot.zoom ? `scale(${shot.zoom})` : undefined,
        transformOrigin: shot.origin,
      }}
    />
  );
}

/** Displayed width of a gallery photo × its zoom (a 1.9× crop needs 1.9× the pixels). */
function zoomSizes(zoom: number, horizontal: boolean) {
  const z = Math.round(zoom * 100) / 100;
  // horizontal: full-height 4:5 → 80vh wide; stacked: full width (half in landscape)
  return horizontal
    ? `${Math.round(80 * z)}vh`
    : `(orientation: landscape) ${Math.round(50 * z)}vw, ${Math.round(100 * z)}vw`;
}

/* ---------- 2. description ---------- */

function Description({ product }: { product: LookProduct }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label={`${product.name} — description`} className="snap-center w-full bg-background px-5 py-20 lg:p-20">
      <div className="mx-auto w-full max-w-[1334px] lg:px-9">
        <div className="w-full rounded-xl border border-dashed border-[#adadad]! p-6 lg:grid lg:grid-cols-2 lg:gap-x-16 lg:p-24">
          <div className="mb-2 lg:col-start-1 lg:max-w-[562px]">
            <h3 className="text-[12px] uppercase leading-[14px]">Description</h3>
            <div className="text-pretty pb-6 pt-4 text-[15px] font-light leading-[18px]">
              <p>{product.description}</p>
              <p className="mt-4 text-muted">SKU: {product.sku}</p>
            </div>
          </div>

          <div className="flex w-full flex-col lg:col-start-2 lg:max-w-[320px] lg:justify-self-end">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="flex w-full items-center justify-between rounded-xl text-start"
            >
              <h3 className="text-[12px] uppercase leading-[14px]">Details</h3>
              <PlusMinus minus={open} />
            </button>
            <div
              className="grid overflow-hidden transition-[grid-template-rows] duration-[666ms]"
              style={{ gridTemplateRows: open ? "1fr" : "0fr", transitionTimingFunction: EASE_OUT }}
            >
              <div className="min-h-0 min-w-0">
                <ul className="space-y-1 pb-2 pt-4 text-[15px] font-light leading-[18px]">
                  {product.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. other suggestions ---------- */

function Suggestions({ currentId }: { currentId: string }) {
  const openProduct = useLookStore((s) => s.openProduct);
  const wishlist = useShop((s) => s.wishlist);
  const toggleWish = useShop((s) => s.toggleWish);
  const items = LOOK_PRODUCTS.filter((p) => p.id !== currentId);
  const current = getLookProduct(currentId);

  const rowRef = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const readEdges = useCallback(() => {
    const r = rowRef.current;
    if (!r) return;
    setEdge({ start: r.scrollLeft <= 2, end: r.scrollLeft + r.clientWidth >= r.scrollWidth - 2 });
  }, []);
  useEffect(() => {
    readEdges();
    window.addEventListener("resize", readEdges);
    return () => window.removeEventListener("resize", readEdges);
  }, [readEdges, currentId]);

  const page = (dir: 1 | -1) => {
    const r = rowRef.current;
    const card = r?.querySelector<HTMLElement>("[data-card]");
    if (!r || !card) return;
    const gap = parseFloat(getComputedStyle(card.parentElement!).columnGap) || 0;
    r.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: "smooth" });
  };

  return (
    <section
      aria-label="Other suggestions"
      className="snap-start relative flex min-h-svh w-full flex-col justify-center gap-[30px] overflow-hidden bg-[#8e8a85] pb-[150px] pt-[72px] lg:pb-[160px] lg:pt-[186px]"
    >
      {/* soft full-bleed backdrop from the current product */}
      {current && (
        <div aria-hidden className="absolute inset-0">
          {/* blurred to mush anyway — a tiny file is enough */}
          <ShotImg shot={current.gallery[0]} alt="" sizes="96px" quality={50} className="scale-125 blur-3xl" />
          <div className="absolute inset-0 bg-black/30" />
        </div>
      )}

      <h2 className="relative px-5 text-[12px] uppercase leading-[14px] text-white lg:px-10">Other suggestions</h2>

      <div className="relative w-full">
        <div
          ref={rowRef}
          onScroll={readEdges}
          className="w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="inline-flex h-[min(417px,calc(100svh-160px))] gap-5 px-5 lg:h-[min(628px,calc(100svh-120px))] lg:gap-10 lg:px-10">
            {items.map((p) => {
              const saved = wishlist.some((w) => w.id === p.id);
              return (
                <div key={p.id} data-card className="group/card relative aspect-[4/5] h-full snap-center">
                  <button
                    type="button"
                    onClick={() => openProduct(p.id)}
                    aria-label={`View ${p.name}`}
                    className="absolute inset-0 block overflow-hidden bg-[#e9e4dc]"
                  >
                    <ShotImg
                      shot={p.gallery[0]}
                      alt=""
                      sizes="(min-width: 1024px) min(500px, 64vh), min(340px, 52vh)"
                      className="transition-transform duration-700 ease-out group-hover/card:scale-[1.03]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      if (!saved) flyHeart(e.currentTarget);
                      toggleWish(lookShopItem(p));
                    }}
                    aria-pressed={saved}
                    aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
                    className="group/h absolute bottom-4 right-4 grid size-6 place-items-center rounded-full text-[#f1ede7]"
                  >
                    <span aria-hidden className="absolute inset-0 rounded-full bg-[#dfdbd8] opacity-30 transition-opacity duration-300 group-hover/h:opacity-50" />
                    <Heart filled={saved} size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 pt-6 lg:px-10">
          <RoundBtn label="Previous suggestions" disabled={edge.start} onClick={() => page(-1)}>
            <Caret />
          </RoundBtn>
          <RoundBtn label="Next suggestions" disabled={edge.end} onClick={() => page(1)}>
            <Caret className="rotate-180" />
          </RoundBtn>
        </div>
      </div>
    </section>
  );
}

function RoundBtn({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="group/r relative grid size-10 place-items-center rounded-full text-white transition-opacity duration-300 disabled:opacity-30"
    >
      <span aria-hidden className="absolute inset-0 rounded-full border border-[#282828]! bg-[#dfdbd8] opacity-10 transition-opacity duration-300 group-enabled/r:group-hover/r:opacity-25" />
      <span className="relative">{children}</span>
    </button>
  );
}

/* ---------- icons ---------- */

function Caret({ className }: { className?: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className={className}>
      <path d="M14 7l-5 5 5 5" />
    </svg>
  );
}

function PlusMinus({ minus }: { minus: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <line x1="8" y1="12" x2="16" y2="12" />
      <line x1="12" y1="8" x2="12" y2="16" className="origin-center transition-transform duration-300" style={{ transform: minus ? "scaleY(0)" : undefined }} />
    </svg>
  );
}

export function Heart({ filled, size = 24 }: { filled: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={size < 16 ? 2 : 1.4}
      strokeLinejoin="round"
      className="relative transition-[fill] duration-300"
    >
      <path d="M12 20s-7-4.5-9.5-9A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9.5 5c-2.5 4.5-9.5 9-9.5 9Z" />
    </svg>
  );
}
