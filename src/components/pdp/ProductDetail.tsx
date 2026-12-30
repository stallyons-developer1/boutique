"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import { PACKAGING_COPY, SHIPPING_COPY } from "@/lib/catalog";
import { flyHeart } from "@/lib/flyHeart";
import { useShop, type ShopItem } from "@/lib/shopStore";
import { cn, formatPrice, posOf } from "@/lib/utils";
import Drawer, { TabRow } from "@/components/pdp/Drawer";

type DrawerKind = null | "details" | "size" | "boutique" | "help";
const DETAIL_TABS = ["Description", "Packaging", "Shipping and returns"];
const PIN_QUERY = "(min-width: 1024px) and (hover: hover)";

/**
 * Product page top block, built on the reference boutique's product page.
 *
 * Desktop (≥1024px, mouse): gallery | wishlist+share | details. The block is
 * pinned under the header and, while it is pinned, scrolling the page moves
 * the image column 1:1 (the page itself stays put); once the last image is
 * fully in view the block lets go and the page carries on. The details column
 * rides along proportionally if it is taller than the screen.
 *
 * Phones/tablets: a vertical image box you can swipe through (it hands the
 * scroll back to the page at either end), then the details. ADD TO CART pins
 * to the bottom of the screen once it has scrolled away.
 */
export default function ProductDetail({ product }: { product: CatalogProduct }) {
  const [colour, setColour] = useState(0);
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [drawer, setDrawer] = useState<DrawerKind>(null);
  const [tab, setTab] = useState(0);
  const addAfterSize = useRef(false);

  const addToCart = useShop((s) => s.addToCart);
  const hydrated = useShop((s) => s.hydrated);

  const item: ShopItem = useMemo(
    () => ({
      id: `p-${product.slug}`,
      name: product.name,
      image: product.image,
      pos: posOf(product.imagePos),
      price: product.price,
      href: `/products/${product.slug}`,
    }),
    [product],
  );

  // the visit goes into "My Journey" (once the saved history is loaded)
  useEffect(() => {
    if (hydrated) useShop.getState().logProduct(item);
  }, [hydrated, item]);

  // picking another colourway brings its frames to the front
  const images = useMemo(() => {
    const g = product.gallery;
    return colour ? [...g.slice(colour % g.length), ...g.slice(0, colour % g.length)] : g;
  }, [product.gallery, colour]);

  const cw = product.colourways[colour];
  const add = (chosen = size) => {
    if (!chosen) {
      addAfterSize.current = true;
      setDrawer("size");
      return;
    }
    const label = product.colourways.length > 1 ? `${cw.name} / ${chosen}` : chosen;
    addToCart(item, label);
  };
  const openDetails = (i: number) => {
    setTab(i);
    setDrawer("details");
  };
  const chooseSize = (s: string) => {
    setSize(s);
    setDrawer(null);
    if (addAfterSize.current) {
      addAfterSize.current = false;
      add(s);
    }
  };

  /* ---------- pinned gallery (desktop) / swipe box (touch) ---------- */
  const wrapRef = useRef<HTMLDivElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const atcRef = useRef<HTMLButtonElement>(null);
  const atcDeskRef = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(0);
  const pin = useRef({ on: false, range: 0, start: 0 });

  useLayoutEffect(() => {
    const wrap = wrapRef.current!;
    const block = blockRef.current!;
    const box = boxRef.current!;
    const info = infoRef.current!;
    const mq = window.matchMedia(PIN_QUERY);
    let infoOver = 0;
    let frame = 0;

    const slideIndex = () => {
      const slides = box.children;
      const max = box.scrollHeight - box.clientHeight;
      if (box.scrollTop >= max - 2) return slides.length - 1;
      const mid = box.scrollTop + box.clientHeight / 2;
      let idx = 0;
      for (let i = 0; i < slides.length; i++) if ((slides[i] as HTMLElement).offsetTop <= mid) idx = i;
      return idx;
    };
    const syncDots = () => setActive(slideIndex());

    const update = () => {
      frame = 0;
      const p = pin.current;
      if (!p.on) return;
      const t = Math.min(Math.max(window.scrollY - p.start, 0), p.range);
      box.scrollTop = t;
      info.scrollTop = p.range ? (t / p.range) * infoOver : 0;
      syncDots();
    };
    const measure = () => {
      const p = pin.current;
      p.on = mq.matches;
      box.style.overflowY = p.on ? "hidden" : "";
      info.style.overflowY = p.on ? "hidden" : "";
      if (!p.on) {
        wrap.style.height = "";
        info.scrollTop = 0;
        syncDots();
        return;
      }
      p.range = Math.max(0, box.scrollHeight - box.clientHeight);
      infoOver = Math.max(0, info.scrollHeight - info.clientHeight);
      wrap.style.height = `${block.offsetHeight + p.range}px`;
      const top = parseFloat(getComputedStyle(block).top) || 0;
      p.start = wrap.getBoundingClientRect().top + window.scrollY - top;
      update();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onBoxScroll = () => {
      if (!pin.current.on) syncDots();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(block);
    ro.observe(box.firstElementChild ?? box);
    ro.observe(info.firstElementChild ?? info);
    window.addEventListener("scroll", onScroll, { passive: true });
    box.addEventListener("scroll", onBoxScroll, { passive: true });
    mq.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      box.removeEventListener("scroll", onBoxScroll);
      mq.removeEventListener("change", measure);
      wrap.style.height = "";
    };
  }, [images]);

  // bullets: jump to an image (desktop scrolls the page, touch scrolls the box)
  const goTo = (i: number) => {
    const box = boxRef.current!;
    const slide = box.children[i] as HTMLElement | undefined;
    if (!slide) return;
    const p = pin.current;
    const target = Math.min(slide.offsetTop, box.scrollHeight - box.clientHeight);
    if (p.on) window.scrollTo({ top: p.start + Math.min(target, p.range), behavior: "smooth" });
    else box.scrollTo({ top: target, behavior: "smooth" });
  };

  // a new colourway starts the gallery from its first frame
  useEffect(() => {
    const box = boxRef.current;
    if (box && !pin.current.on) box.scrollTop = 0;
  }, [images]);

  /* ---------- sticky add bars ---------- */
  const [barShown, setBarShown] = useState(false);
  useEffect(() => {
    // phones observe the ADD TO CART under the price, desktop the one in the
    // details column — whichever is actually displayed
    const buttons = [atcRef.current, atcDeskRef.current].filter(Boolean) as HTMLElement[];
    const gone = new Map<Element, boolean>();
    let footerIn = false;
    const apply = () => {
      const shown = buttons.find((b) => b.offsetParent !== null);
      setBarShown(!!shown && !!gone.get(shown) && !footerIn);
    };
    const io = new IntersectionObserver((entries) => {
      // only once it has scrolled away upwards (not before reaching it)
      for (const e of entries) gone.set(e.target, !e.isIntersecting && e.boundingClientRect.bottom < 0);
      apply();
    });
    buttons.forEach((b) => io.observe(b));
    const footer = document.querySelector("footer");
    const fo = new IntersectionObserver(([e]) => {
      footerIn = e.isIntersecting;
      apply();
    });
    if (footer) fo.observe(footer);
    window.addEventListener("resize", apply);
    return () => {
      io.disconnect();
      fo.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  const crumbs = [
    { label: "Women", href: "/products" },
    { label: product.group, href: "/products" },
    { label: product.category, href: "/products" },
  ];

  return (
    <>
      <div ref={wrapRef} className="relative">
        <div
          ref={blockRef}
          className="flex w-full flex-col items-center gap-0 lg:sticky lg:top-32 lg:h-[calc(100vh-8rem)] lg:flex-row lg:items-stretch lg:gap-2 lg:overflow-hidden lg:[@media(hover:none)]:static lg:[@media(hover:none)]:h-auto lg:[@media(hover:none)]:overflow-visible"
        >
          {/* gallery */}
          <div className="relative w-full self-stretch lg:w-[46%]">
            <div
              ref={boxRef}
              aria-label="Product images"
              className="pdp-noscroll relative flex h-[calc(100vw*4/3)] w-full flex-col gap-[5px] overflow-y-auto overscroll-y-auto lg:h-full lg:gap-2 lg:[@media(hover:none)]:h-[calc(100vh-8rem)]"
            >
              {images.map((src, i) => (
                <div key={`${src}-${i}`} className="relative aspect-[3/4] w-full shrink-0 bg-[#e8e8e6]">
                  <Image
                    src={src}
                    alt={i === 0 ? product.name : ""}
                    fill
                    priority={i === 0}
                    sizes="(min-width: 1024px) 46vw, 100vw"
                    className={cn("object-cover", product.imagePos ?? "object-top")}
                    draggable={false}
                  />
                </div>
              ))}
            </div>
            {/* vertical bullets */}
            <div className="absolute right-[30px] top-[49px] z-[1] flex flex-col gap-2 lg:right-11">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to image ${i + 1}`}
                  aria-current={i === active}
                  onClick={() => goTo(i)}
                  className={cn(
                    "size-1.5 rounded-full transition-[background-color,transform] duration-200",
                    i === active ? "bg-[#5f5f5f]" : "bg-[rgba(95,95,95,0.5)] hover:bg-[#5f5f5f]",
                  )}
                />
              ))}
            </div>
          </div>

          {/* wishlist + share (desktop column) */}
          <div className="hidden w-[8%] flex-col items-center gap-2 pt-8 lg:flex">
            <PdpHeart item={item} />
            <ShareButton title={product.name} />
          </div>

          {/* details */}
          <div ref={infoRef} className="pdp-noscroll w-full lg:w-[46%]">
            <div className="flex w-full flex-col gap-[15px] px-6 pb-[15px] pt-[22px] text-[#1a202c] md:items-start lg:gap-[30px] lg:py-5 lg:pl-0 lg:pr-[100px]">
              {/* breadcrumb */}
              <nav aria-label="Breadcrumb" className="hidden pt-5 lg:block">
                <ol className="flex items-center text-[12px] font-[350] leading-[14px] tracking-[1px]">
                  {crumbs.map((c, i) => (
                    <li key={c.label} className="flex items-center">
                      {i > 0 && <span className="mx-3 text-[#6f6f6f]">/</span>}
                      {i === crumbs.length - 1 ? (
                        <span aria-current="page" className="text-[#262626]">
                          {c.label}
                        </span>
                      ) : (
                        <Link href={c.href} className="text-[#6f6f6f] transition-colors duration-150 ease-[cubic-bezier(0,0,0.2,1)] hover:underline">
                          {c.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              </nav>

              {/* name + price */}
              <div className="flex w-full flex-col gap-[15px] lg:mt-5 lg:gap-2.5">
                <h1 className="text-[14px] font-normal leading-[17px] tracking-[0.05em] lg:text-[16px] lg:leading-5">{product.name}</h1>
                <div className="flex items-center justify-between">
                  <p className="text-[14px] font-[350] leading-[17px] tracking-[0.05em] text-[#6f6f6f] lg:text-[16px] lg:font-normal lg:leading-5">
                    {formatPrice(product.price)}
                  </p>
                  <div className="flex items-center gap-[15px] lg:hidden">
                    <PdpHeart item={item} />
                    <ShareButton title={product.name} />
                  </div>
                </div>
              </div>

              {/* phones: ADD TO CART comes straight after the price */}
              <AddButton ref={atcRef} onClick={() => add()} className="lg:hidden" />

              {/* colour + size */}
              <div className="flex w-full flex-col lg:mt-[15px]">
                <ColourRow product={product} colour={colour} onPick={setColour} onMore={() => openDetails(0)} />
                <Divider className="mt-[22px]" />
                <button
                  type="button"
                  onClick={() => setDrawer("size")}
                  className="my-2 flex min-h-12 w-full items-center justify-between text-left text-[14px] font-normal leading-[17px] tracking-[0.05em]"
                >
                  <span>Size: {size ?? "Select"}</span>
                  <Chevron />
                </button>
                <Divider />
              </div>

              {/* desktop ADD TO CART */}
              <AddButton ref={atcDeskRef} onClick={() => add()} className="mt-[17px] hidden lg:flex" />

              {/* drawer rows */}
              <div className="flex w-full flex-col">
                {DETAIL_TABS.map((t, i) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => openDetails(i)}
                    className="flex min-h-10 w-full items-center justify-between text-left text-[14px] font-normal leading-[17px] tracking-[0.05em] md:min-h-8"
                  >
                    {i === 0 ? "Details" : t}
                    <Chevron />
                  </button>
                ))}
              </div>

              {/* boutique / help */}
              <div className="flex w-full flex-col items-start lg:flex-row lg:flex-wrap lg:justify-center lg:gap-x-[60px]">
                <UnderlineButton icon={<PinIcon />} onClick={() => setDrawer("boutique")}>
                  Find in boutique
                </UnderlineButton>
                <UnderlineButton icon={<MailIcon />} onClick={() => setDrawer("help")}>
                  May we help you?
                </UnderlineButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* phones: ADD TO CART pinned to the bottom once the in-page one is gone */}
      <div
        aria-hidden={!barShown}
        className={cn(
          "fixed inset-x-6 bottom-8 z-40 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] lg:hidden",
          barShown ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0",
        )}
      >
        <AddButton ref={null} onClick={() => add()} tabIndex={barShown ? 0 : -1} />
      </div>

      {/* desktop: compact add bar */}
      <StickyAddBar
        shown={barShown}
        product={product}
        colour={colour}
        onColour={setColour}
        size={size}
        onSize={setSize}
        onAdd={() => add()}
      />

      {/* drawers */}
      <Drawer open={drawer === "details"} onClose={() => setDrawer(null)} label="Product details">
        <TabRow tabs={DETAIL_TABS} active={tab} onChange={setTab} className="gap-6 overflow-x-auto pdp-noscroll md:gap-10" />
        <div className="pb-6 pt-9">
          {tab === 0 && <DescriptionTab product={product} colour={cw.name} />}
          {tab === 1 && (
            <DrawerSection title={PACKAGING_COPY.title} lead={PACKAGING_COPY.lead} body={PACKAGING_COPY.body} />
          )}
          {tab === 2 && (
            <div className="flex flex-col gap-14">
              {SHIPPING_COPY.sections.map((s) => (
                <DrawerSection key={s.heading} title={s.heading} body={s.body} />
              ))}
            </div>
          )}
        </div>
      </Drawer>

      <Drawer
        open={drawer === "size"}
        onClose={() => {
          addAfterSize.current = false;
          setDrawer(null);
        }}
        label="Select size"
      >
        <h3 className="pt-1 text-[20px] font-normal leading-[26px] tracking-[1px]">Select size</h3>
        <p className="mt-3 text-[14px] font-[350] leading-[17px] tracking-[0.05em] text-[#6f6f6f]">
          {product.sizes.length > 1 ? "Our pieces follow international sizing. If you are between sizes, choose the larger one." : "This piece comes in one size."}
        </p>
        <ul className="mt-8 border-t border-[#d2d2d2]!">
          {product.sizes.map((s) => (
            <li key={s} className="border-b border-[#d2d2d2]!">
              <button
                type="button"
                onClick={() => chooseSize(s)}
                aria-pressed={s === size}
                className="flex min-h-12 w-full items-center justify-between text-left text-[14px] leading-[17px] tracking-[0.05em] transition-colors duration-150 hover:text-[#6f6f6f]"
              >
                {s}
                {s === size && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <path d="M4 12.5l5 5L20 6.5" />
                  </svg>
                )}
              </button>
            </li>
          ))}
        </ul>
      </Drawer>

      <Drawer open={drawer === "boutique"} onClose={() => setDrawer(null)} label="Find in boutique">
        <BoutiqueForm product={product} colour={cw.name} size={size} />
      </Drawer>

      <Drawer open={drawer === "help"} onClose={() => setDrawer(null)} label="May we help you?">
        <HelpForm product={product} />
      </Drawer>
    </>
  );
}

/* ------------------------------------------------------------------ */

function Divider({ className }: { className?: string }) {
  return <hr className={cn("w-full border-0 border-b border-[#d2d2d2]! opacity-60", className)} />;
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg className={cn("size-4 shrink-0", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

function AddButton({
  ref,
  onClick,
  className,
  tabIndex,
}: {
  ref: React.Ref<HTMLButtonElement> | null;
  onClick: () => void;
  className?: string;
  tabIndex?: number;
}) {
  return (
    <button
      ref={ref ?? undefined}
      type="button"
      onClick={onClick}
      tabIndex={tabIndex}
      className={cn(
        "flex min-h-[42px] w-full items-center justify-center bg-[#262626] px-2 text-[12px] font-light uppercase leading-3 tracking-[4px] text-white transition-colors duration-150 ease-in-out hover:bg-[#e5e5e5] hover:text-[#262626]",
        className,
      )}
    >
      Add to cart
    </button>
  );
}

function UnderlineButton({ icon, onClick, children }: { icon: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 flex min-h-[42px] items-center gap-3 whitespace-nowrap border-b border-[#1a202c]! text-[12px] font-light uppercase leading-3 tracking-[4px]"
    >
      <span className="grid w-5 place-items-center">{icon}</span>
      {children}
    </button>
  );
}

function ColourRow({
  product,
  colour,
  onPick,
  onMore,
}: {
  product: CatalogProduct;
  colour: number;
  onPick: (i: number) => void;
  onMore: () => void;
}) {
  const list = product.colourways;
  // phones show three swatches and a "+" for the rest (like the reference)
  const extra = list.length > 3;
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <p className="text-[14px] font-normal leading-[17px] tracking-[0.05em]">Color: {list[colour].name}</p>
      <div className="flex items-center gap-2.5">
        {list.map((c, i) => (
          <button
            key={c.name}
            type="button"
            onClick={() => onPick(i)}
            aria-label={c.name}
            aria-pressed={i === colour}
            className={cn(
              "group/sw relative size-[26px] shrink-0 rounded-full after:pointer-events-none after:absolute after:inset-0 after:rounded-full after:border after:border-transparent after:transition-[border-color] after:duration-150 hover:after:border-[#d2d2d2] md:size-6",
              i > 2 && "max-md:hidden",
            )}
          >
            <span
              className={cn(
                "absolute inset-0 box-border rounded-full border p-[3px] group-hover/sw:border-[#d2d2d2]!",
                i === colour ? "border-[#d2d2d2]!" : "border-transparent!",
              )}
            >
              <span className="block size-full rounded-full border border-black!" style={{ background: c.hex }} />
            </span>
          </button>
        ))}
        {extra && (
          <button type="button" onClick={onMore} aria-label="More colours" className="grid size-[26px] place-items-center md:hidden">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
              <path d="M12 3v18M3 12h18" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

function PdpHeart({ item }: { item: ShopItem }) {
  const saved = useShop((s) => s.wishlist.some((w) => w.id === item.id));
  const toggleWish = useShop((s) => s.toggleWish);
  return (
    <button
      type="button"
      onClick={(e) => {
        if (!saved) flyHeart(e.currentTarget);
        toggleWish(item);
      }}
      aria-pressed={saved}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      className="grid size-9 place-items-center rounded-full bg-white/70 text-[#262626] transition-colors duration-150 ease-in-out hover:text-[#262626]"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M12 20s-7-4.5-9.5-9A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9.5 5c-2.5 4.5-9.5 9-9.5 9Z" />
      </svg>
    </button>
  );
}

function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* dismissed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* no clipboard */
    }
  };
  return (
    <button type="button" onClick={share} aria-label="Share" className="relative grid size-9 place-items-center text-[#262626]">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="18" cy="5.5" r="2.5" />
        <circle cx="6" cy="12" r="2.5" />
        <circle cx="18" cy="18.5" r="2.5" />
        <path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" />
      </svg>
      <span
        className={cn(
          "pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap bg-[#262626] px-2 py-1 text-[11px] tracking-[0.05em] text-white transition-opacity duration-200",
          copied ? "opacity-100" : "opacity-0",
        )}
      >
        Link copied
      </span>
    </button>
  );
}

/* ---------- desktop sticky add bar ---------- */

function StickyAddBar({
  shown,
  product,
  colour,
  onColour,
  size,
  onSize,
  onAdd,
}: {
  shown: boolean;
  product: CatalogProduct;
  colour: number;
  onColour: (i: number) => void;
  size: string | null;
  onSize: (s: string) => void;
  onAdd: () => void;
}) {
  const [menu, setMenu] = useState<null | "colour" | "size">(null);
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [menu]);
  const visible = shown || menu !== null;
  const cw = product.colourways[colour];

  return (
    <div
      ref={barRef}
      aria-hidden={!visible}
      className={cn(
        "fixed inset-x-[30px] bottom-[30px] z-40 hidden h-16 items-center justify-between gap-6 border border-[#262626]! bg-white pl-4 pr-2 text-[#1a202c] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] lg:flex",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[calc(100%+30px)] opacity-0",
      )}
    >
      <div className="flex min-w-0 items-baseline gap-4">
        <p className="truncate text-[16px] leading-5 tracking-[0.05em]">{product.name}</p>
        <p className="shrink-0 text-[16px] leading-5 tracking-[0.05em] text-[#262626]">{formatPrice(product.price)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-10">
        <BarSelect
          open={menu === "colour"}
          onToggle={() => setMenu(menu === "colour" ? null : "colour")}
          label={
            <>
              <span className="grid size-[22px] place-items-center rounded-full border border-[#d2d2d2]!">
                <span className="size-4 rounded-full border border-black!" style={{ background: cw.hex }} />
              </span>
              {cw.name}
            </>
          }
          options={product.colourways.map((c, i) => ({
            key: c.name,
            selected: i === colour,
            node: (
              <>
                <span className="size-3.5 rounded-full border border-black!" style={{ background: c.hex }} />
                {c.name}
              </>
            ),
            pick: () => onColour(i),
          }))}
          onPick={() => setMenu(null)}
        />
        <BarSelect
          open={menu === "size"}
          onToggle={() => setMenu(menu === "size" ? null : "size")}
          label={size ?? "Size"}
          options={product.sizes.map((s) => ({ key: s, selected: s === size, node: s, pick: () => onSize(s) }))}
          onPick={() => setMenu(null)}
        />
        <button
          type="button"
          tabIndex={visible ? 0 : -1}
          onClick={() => (size ? onAdd() : setMenu("size"))}
          className="flex h-12 w-[180px] items-center justify-center bg-[#262626] text-[16px] font-light uppercase tracking-[1px] text-white transition-colors duration-150 ease-in-out hover:bg-[#e5e5e5] hover:text-[#262626]"
        >
          Add
        </button>
      </div>
    </div>
  );
}

function BarSelect({
  open,
  onToggle,
  label,
  options,
  onPick,
}: {
  open: boolean;
  onToggle: () => void;
  label: ReactNode;
  options: { key: string; selected: boolean; node: ReactNode; pick: () => void }[];
  onPick: () => void;
}) {
  return (
    <div className="relative">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex items-center gap-2 text-[14px] leading-[17px] tracking-[0.05em]">
        {label}
        <svg className={cn("size-4 transition-transform duration-200", open && "rotate-180")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>
      <ul
        className={cn(
          "absolute bottom-[calc(100%+22px)] left-1/2 min-w-[180px] -translate-x-1/2 border border-[#262626]! bg-white py-2 transition-[opacity,transform] duration-200",
          open ? "opacity-100" : "pointer-events-none translate-y-1 opacity-0",
        )}
      >
        {options.map((o) => (
          <li key={o.key}>
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                o.pick();
                onPick();
              }}
              className={cn(
                "flex w-full items-center gap-2 px-4 py-2 text-left text-[14px] leading-[17px] tracking-[0.05em] hover:bg-[#f4f4f4]",
                o.selected && "underline underline-offset-4",
              )}
            >
              {o.node}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- drawer content ---------- */

function DrawerSection({ title, lead, body }: { title: string; lead?: string; body: string[] }) {
  return (
    <section>
      <h3 className="text-[20px] font-normal leading-[26px] tracking-[1px]">{title}</h3>
      {lead && <p className="mt-4 text-[14px] font-normal leading-[17px] tracking-[0.05em]">{lead}</p>}
      <div className="mt-3 flex flex-col gap-3 text-[14px] font-[350] leading-[17px] tracking-[0.05em]">
        {body.map((b) => (
          <p key={b}>{b}</p>
        ))}
      </div>
    </section>
  );
}

function DescriptionTab({ product, colour }: { product: CatalogProduct; colour: string }) {
  return (
    <div className="flex flex-col gap-14">
      <section>
        <h3 className="text-[20px] font-normal leading-[26px] tracking-[1px]">Description</h3>
        <p className="mt-4 text-[14px] font-normal leading-[17px] tracking-[0.05em]">{product.headline}</p>
        <div className="mt-3 flex flex-col gap-3 text-[14px] font-[350] leading-[17px] tracking-[0.05em]">
          {product.story.map((s) => (
            <p key={s}>{s}</p>
          ))}
          <p className="font-normal">SKU: {product.sku}</p>
          <p className="font-normal">Color: {colour}</p>
        </div>
      </section>
      <section>
        <h3 className="text-[20px] font-normal leading-[26px] tracking-[1px]">Materials and details</h3>
        <div className="mt-4 flex flex-col gap-3 text-[14px] font-[350] leading-[17px] tracking-[0.05em]">
          <p>{product.materials}</p>
          <p>{product.care}</p>
        </div>
        <ul className="mt-10 flex flex-col gap-2 text-[14px] font-[350] leading-[17px] tracking-[0.05em]">
          {product.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const CITIES = ["Lahore", "Karachi", "Islamabad"];

function BoutiqueForm({ product, colour, size }: { product: CatalogProduct; colour: string; size: string | null }) {
  const [city, setCity] = useState(CITIES[0]);
  const [sent, setSent] = useState(false);
  return (
    <div className="pt-1">
      <h3 className="text-[20px] font-normal leading-[26px] tracking-[1px]">Find in boutique</h3>
      <p className="mt-4 text-[14px] font-[350] leading-[17px] tracking-[0.05em]">
        Choose a city and we will check whether {product.name} ({colour}
        {size ? `, ${size}` : ""}) is waiting for you in our boutique there.
      </p>
      <div className="mt-8 border-t border-[#d2d2d2]!">
        {CITIES.map((c) => (
          <label key={c} className="flex min-h-12 cursor-pointer items-center justify-between border-b border-[#d2d2d2]! text-[14px] tracking-[0.05em]">
            {c}
            <input type="radio" name="city" checked={city === c} onChange={() => setCity(c)} className="size-4 accent-[#262626]" />
          </label>
        ))}
      </div>
      {sent ? (
        <p className="mt-8 text-[14px] leading-[17px] tracking-[0.05em]">Thank you — our {city} boutique will confirm availability shortly.</p>
      ) : (
        <button
          type="button"
          onClick={() => setSent(true)}
          className="mt-8 flex min-h-[42px] w-full items-center justify-center bg-[#262626] text-[12px] font-light uppercase tracking-[4px] text-white transition-colors duration-150 hover:bg-[#e5e5e5] hover:text-[#262626]"
        >
          Check availability
        </button>
      )}
    </div>
  );
}

function HelpForm({ product }: { product: CatalogProduct }) {
  const [sent, setSent] = useState(false);
  const field =
    "w-full border-0 border-b border-[#d2d2d2]! bg-transparent py-3 text-[14px] tracking-[0.05em] outline-none placeholder:text-[#6f6f6f] focus:border-[#262626]!";
  return (
    <div className="pt-1">
      <h3 className="text-[20px] font-normal leading-[26px] tracking-[1px]">May we help you?</h3>
      <p className="mt-4 text-[14px] font-[350] leading-[17px] tracking-[0.05em]">
        Our client advisors are happy to help with sizing, styling or anything about {product.name}.
      </p>
      {sent ? (
        <p className="mt-8 text-[14px] leading-[17px] tracking-[0.05em]">Thank you — a client advisor will be in touch soon.</p>
      ) : (
        <form
          className="mt-6 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
          }}
        >
          <input required placeholder="Name" className={field} />
          <input required type="email" placeholder="Email" className={field} />
          <textarea required rows={4} placeholder="Your message" className={cn(field, "resize-none")} />
          <button
            type="submit"
            className="mt-6 flex min-h-[42px] w-full items-center justify-center bg-[#262626] text-[12px] font-light uppercase tracking-[4px] text-white transition-colors duration-150 hover:bg-[#e5e5e5] hover:text-[#262626]"
          >
            Send
          </button>
        </form>
      )}
    </div>
  );
}

function PinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
      <path d="M12 21s-6.5-6.2-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
      <rect x="3" y="5.5" width="18" height="13" rx="1" />
      <path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
    </svg>
  );
}
