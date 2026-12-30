"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getCatalogProduct, type CatalogProduct } from "@/lib/catalog";
import { productForLine } from "@/lib/cartLine";
import { useShop, type ShopItem } from "@/lib/shopStore";
import { cn, formatPrice, posOf } from "@/lib/utils";
import Drawer from "@/components/pdp/Drawer";

/**
 * "My Wishlist", laid out after the reference boutique's wishlist page:
 * breadcrumb, a centred title with the count, SAVE / SHARE / BUY N PRODUCTS,
 * then a 3-column grid of the saved pieces. Each tile's heart takes the piece
 * off the list and its "+" lays a quick-buy panel over the photo.
 *
 * Phones: one piece per row edge to edge, SAVE under the title and SHARE /
 * BUY in a bar fixed to the bottom edge.
 *
 * Sharing makes a link (/wishlist?shared=slug,slug) that opens the same grid
 * as a read-only "Shared Wishlist" for whoever receives it.
 */

type Piece = { item: ShopItem; product?: CatalogProduct };

const toItem = (p: CatalogProduct): ShopItem => ({
  id: `p-${p.slug}`,
  name: p.name,
  image: p.image,
  pos: posOf(p.imagePos),
  price: p.price,
  href: `/products/${p.slug}`,
});

const btnCls =
  "inline-flex h-12 items-center justify-center gap-2 border border-[#262626]! bg-white px-3 text-[14px] font-light uppercase leading-[14px] tracking-[1px] text-[#262626] transition-[background-color,border-color] duration-150 ease-in-out hover:border-transparent! hover:bg-[#e5e5e5]";

export default function Wishlist() {
  const wishlist = useShop((s) => s.wishlist);
  const hydrated = useShop((s) => s.hydrated);
  const shared = useSearchParams().get("shared");

  const pieces: Piece[] = useMemo(() => {
    if (shared !== null) {
      return shared
        .split(",")
        .map((slug) => getCatalogProduct(slug.trim()))
        .filter((p): p is CatalogProduct => !!p)
        .map((p) => ({ item: toItem(p), product: p }));
    }
    return wishlist.map((w) => ({ item: w, product: productForLine(w) }));
  }, [shared, wishlist]);

  const [shareOpen, setShareOpen] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const addToCart = useShop((s) => s.addToCart);
  const openPanel = useShop((s) => s.openPanel);

  // one-size pieces go straight to the bag; otherwise sizes are picked first
  const buy = () => {
    if (pieces.some(needsSize)) {
      setBuyOpen(true);
      return;
    }
    pieces.forEach((p) => addToCart(p.item, oneSize(p)));
    openPanel("cart");
  };

  if (!hydrated && shared === null) return <div className="min-h-[70vh]" />;

  const isShared = shared !== null;
  const n = pieces.length;
  const shareUrl = (() => {
    const slugs = pieces.map((p) => p.product?.slug).filter(Boolean);
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    return `${origin}/wishlist?shared=${slugs.join(",")}`;
  })();

  return (
    <div className="bg-white pb-12 text-[#1a202c] md:pb-0">
      <div className="mb-8 px-4 md:mb-0 md:px-8">
        <nav aria-label="Breadcrumb" className="hidden py-6 md:flex">
          <ol className="flex items-center text-[14px] font-medium leading-[17px] tracking-[1px]">
            <li className="flex items-center">
              <Link href="/" className="text-[#6f6f6f] underline transition-colors duration-150 hover:text-[#262626]">
                Home
              </Link>
              <span aria-hidden className="mx-2 text-[16px] font-light leading-6 text-[#6f6f6f]">
                /
              </span>
            </li>
            <li aria-current="page" className="text-[#262626]">
              {isShared ? "Shared Wishlist" : "My Wishlist"}
            </li>
          </ol>
        </nav>
        <div className="flex flex-col items-center justify-center gap-5 pt-6 text-center md:pt-0">
          <h1 className="py-3 text-[36px] font-light leading-[42px] tracking-[1.5px] md:py-0">
            {isShared ? "Shared Wishlist" : "My Wishlist"}
          </h1>
          <p className="mb-8 px-6 text-[18px] font-normal leading-6 tracking-[1.5px]">
            {n === 0
              ? isShared
                ? "This wishlist has no pieces"
                : "Your Wishlist is empty"
              : isShared
                ? `${n} ${n === 1 ? "item" : "items"} chosen for you`
                : `You have ${n} ${n === 1 ? "item" : "items"} on your Wishlist`}
          </p>
        </div>

        {!isShared && n > 0 && (
          <div className="relative mb-0 mt-5 flex justify-center gap-4 md:mb-4 md:justify-start">
            <button
              type="button"
              className={btnCls}
              onClick={() => {
                setSaved(true);
                setTimeout(() => setSaved(false), 3000);
              }}
            >
              Save wishlist
            </button>
            <div className="relative hidden md:block">
              <button type="button" className={btnCls} aria-haspopup="dialog" aria-expanded={shareOpen} onClick={() => setShareOpen(!shareOpen)}>
                Share wishlist <ShareIcon />
              </button>
              {shareOpen && <ShareBox url={shareUrl} onClose={() => setShareOpen(false)} />}
            </div>
            <button type="button" className={cn(btnCls, "max-md:hidden")} onClick={buy}>
              Buy {n} {n === 1 ? "product" : "products"}
            </button>
            <p
              role="status"
              className={cn(
                "absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[12px] tracking-[0.6px] text-[#6f6f6f] transition-opacity duration-300 md:left-0 md:translate-x-0",
                saved ? "opacity-100" : "opacity-0",
              )}
            >
              Your wishlist is saved on this device.
            </p>
          </div>
        )}
        {(isShared || n === 0) && (
          <div className="flex justify-center pb-4">
            <Link href="/products" className={btnCls}>
              Discover the collection
            </Link>
          </div>
        )}
        <hr className="mt-8 border-[#e5e5e5]! opacity-60 md:mt-0" />
      </div>

      {n > 0 && (
        <>
          <ul className="grid grid-cols-1 gap-8 pt-3 md:grid-cols-2 md:px-8 md:pt-10 lg:grid-cols-3">
            {pieces.map((p) => (
              <Tile key={p.item.id} piece={p} />
            ))}
          </ul>
          <p className="mb-4 px-4 py-8 text-center text-[14px] font-normal leading-[17px] tracking-[1px]">
            1-{n} of {n} {n === 1 ? "product" : "products"}
          </p>
        </>
      )}

      {/* phones: share + buy on the bottom edge */}
      {!isShared && n > 0 && (
        <MobileBar>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="flex w-[52%] items-center justify-center gap-2 bg-[#f2f2f2] py-3 text-[10px] font-light uppercase leading-6 tracking-[3px]"
          >
            Share wishlist <ShareIcon />
          </button>
          <button
            type="button"
            onClick={buy}
            className="flex flex-1 items-center justify-center bg-white py-3 text-[10px] font-light uppercase leading-6 tracking-[3px]"
          >
            Buy {n} {n === 1 ? "product" : "products"}
          </button>
        </MobileBar>
      )}
      {shareOpen && (
        <div className="md:hidden">
          <ShareBox url={shareUrl} onClose={() => setShareOpen(false)} sheet />
        </div>
      )}

      {!isShared && <BuyAll open={buyOpen} pieces={pieces} onClose={() => setBuyOpen(false)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* tile                                                                 */

function Tile({ piece }: { piece: Piece }) {
  const { item, product } = piece;
  const isWished = useShop((s) => s.wishlist.some((w) => w.id === item.id));
  const toggleWish = useShop((s) => s.toggleWish);
  const addToCart = useShop((s) => s.addToCart);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const sizes = product?.sizes ?? ["One Size"];
  const colours = product?.colourways ?? [];
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [colour, setColour] = useState(0);
  const [hint, setHint] = useState(false);
  const href = item.href ?? "/products";
  const tag = product?.tag;

  const add = () => {
    if (!size) {
      setHint(true);
      return;
    }
    addToCart(item, colours.length > 1 ? `${colours[colour].name} / ${size}` : size);
    setOpen(false);
  };
  const share = async () => {
    const url = `${window.location.origin}${href}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.name, url });
      } catch {
        /* dismissed */
      }
      return;
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <li className="flex flex-col">
      <div className="relative">
        <Link href={href} aria-label={item.name} className="relative block aspect-[432/550] overflow-hidden bg-[#f2f2f2]">
          <Image src={item.image} alt="" fill sizes="(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 100vw" className="object-cover" style={{ objectPosition: item.pos ?? "top" }} />
        </Link>
        {tag && (
          <span className="absolute left-2 top-2 z-[1] inline-flex items-center rounded-full bg-white/70 px-2 py-1 text-[14px] font-medium uppercase leading-[16.8px] tracking-[2px] md:left-4 md:top-4">
            {tag === "New" ? "New in" : "Sale"}
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleWish(item)}
          aria-label={isWished ? `Remove ${item.name} from Wishlist` : `Add ${item.name} to Wishlist`}
          aria-pressed={isWished}
          className="absolute right-2 top-2 z-[3] inline-flex size-8 items-center justify-center rounded-full bg-white/70 text-[#262626] transition-colors duration-150 ease-in-out hover:text-[#262626] md:right-4 md:top-4 md:size-9"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={isWished ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
            <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" />
          </svg>
        </button>

        {/* quick buy over the photo */}
        {open && (
          <div id={`quick-${item.id}`} className="absolute inset-0 z-[2] flex flex-col bg-white/90 px-14 pb-10 pt-7">
            <div className="flex flex-col gap-4">
              <button type="button" onClick={share} className="flex items-center gap-2 self-start">
                <span className="text-[12px] font-normal uppercase leading-[14px] tracking-[3px]">{copied ? "Link copied" : "Share"}</span>
                <ShareIcon solid />
              </button>
              {product && <p className="text-[12px] font-light leading-[14px] tracking-[0.6px] text-[#6f6f6f]">SKU: {product.sku}</p>}
            </div>
            <div className="flex flex-1 flex-col justify-center">
              {colours.length > 0 && (
                <div className="mb-4">
                  <p className="text-[16px] font-normal leading-5 tracking-[0.6px]">
                    Color: <span className="uppercase">{colours[colour].name}</span>
                  </p>
                  {colours.length > 1 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {colours.map((c, i) => (
                        <button
                          key={c.name}
                          type="button"
                          aria-label={c.name}
                          aria-pressed={i === colour}
                          onClick={() => setColour(i)}
                          className={cn("size-6 rounded-full border p-[3px]", i === colour ? "border-[#262626]!" : "border-transparent!")}
                        >
                          <span className="block size-full rounded-full" style={{ background: c.hex }} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <div className="relative mb-12">
                {sizes.length === 1 ? (
                  <p className="text-[16px] font-normal leading-5 tracking-[0.6px]">Size: {sizes[0]}</p>
                ) : (
                  <>
                    <p className="text-[16px] font-normal leading-5 tracking-[0.6px]">Size: {size ?? ""}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={size === s}
                          onClick={() => {
                            setSize(s);
                            setHint(false);
                          }}
                          className={cn(
                            "border p-[5px] text-[12px] tracking-[3px] lg:hover:border-[#262626]!",
                            size === s ? "border-[#262626]!" : "border-transparent!",
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {hint && (
                  <p role="alert" className="absolute -bottom-7 text-[12px] tracking-[0.48px] text-[#922222]">
                    Please select a size
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={add}
                className="inline-flex h-[54px] w-full items-center justify-center bg-[#262626] px-4 text-[16px] font-light uppercase leading-4 tracking-[1px] text-white transition-colors duration-150 ease-in-out hover:bg-[#e5e5e5] hover:text-[#262626]"
              >
                Add to cart
              </button>
              <Link
                href={href}
                className="mx-auto mt-5 flex items-center border-b border-[#262626]! py-3 text-[16px] font-light uppercase leading-[19px] tracking-[1px] text-[#262626]"
              >
                Go to product
              </Link>
            </div>
          </div>
        )}
      </div>
      <div className="flex items-start gap-2 px-4 pt-3 md:px-0">
        <Link href={href} className="flex min-w-0 flex-1 flex-col tracking-[1.14px]">
          <p className="mb-1.5 text-[16px] font-normal leading-5 tracking-[0.8px]">{item.name}</p>
          {item.price !== undefined && <p className="text-[14px] font-light leading-[17px] tracking-[0.8px]">{formatPrice(item.price)}</p>}
        </Link>
        <button
          type="button"
          aria-label={open ? `Close quick buy for ${item.name}` : `View available sizes and colors for ${item.name}`}
          aria-expanded={open}
          aria-controls={`quick-${item.id}`}
          onClick={() => setOpen(!open)}
          className="flex h-5 w-6 items-center pr-1"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M4 12h16" />
            {!open && <path d="M12 4v16" />}
          </svg>
        </button>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* share                                                                */

/**
 * SHARE box: e-mail, WhatsApp, Pinterest, Facebook, X and "Copy link".
 * Opens under the button on desktop (page dimmed), as a sheet on phones.
 */
function ShareBox({ url, onClose, sheet }: { url: string; onClose: () => void; sheet?: boolean }) {
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const u = encodeURIComponent(url);
  const subject = encodeURIComponent("I would like to share my wishlist with you");
  const links = [
    { label: "E-mail", href: `mailto:?subject=${subject}&body=${u}`, icon: <MailIcon /> },
    { label: "WhatsApp", href: `https://wa.me/?text=${u}`, icon: <ChatIcon /> },
    { label: "Pinterest", href: `https://pinterest.com/pin/create/button/?url=${u}`, icon: <PinIcon /> },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: <FbIcon /> },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${u}`, icon: <XIcon /> },
  ];

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-black/48" onClick={onClose} aria-hidden />
      <section
        role="dialog"
        aria-label="Share wishlist"
        className={cn(
          "z-[61] border border-[#e2e8f0]! bg-white px-4 py-6",
          sheet ? "fixed inset-x-0 bottom-0 rounded-t-lg pb-10" : "absolute left-0 top-[calc(100%+8px)] w-80",
        )}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[12px] font-normal uppercase leading-[14px] tracking-[3px]">Share</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="grid size-[22px] place-items-center text-[#262626]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        <div className="mt-7 flex justify-between">
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noreferrer" aria-label={`Share by ${l.label}`} className="grid h-[25px] w-6 place-items-center text-[#1a202c]">
              {l.icon}
            </a>
          ))}
        </div>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard?.writeText(url);
            setCopied(true);
          }}
          className="mx-auto mt-4 flex items-center gap-2"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M10 14a4 4 0 0 1 0-5.7l2.3-2.3a4 4 0 0 1 5.7 5.7l-1.2 1.2M14 10a4 4 0 0 1 0 5.7l-2.3 2.3a4 4 0 0 1-5.7-5.7l1.2-1.2" />
          </svg>
          <span className="border-b border-[#1a202c]! text-[14px] font-normal leading-[17px] tracking-[1px]">{copied ? "Link copied" : "Copy link"}</span>
        </button>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* buy all                                                              */

/**
 * BUY N PRODUCTS: pieces that come in one size go straight to the cart; the
 * rest open this drawer to pick sizes first. Afterwards the bag preview opens.
 */
const needsSize = (p: Piece) => (p.product?.sizes.length ?? 1) > 1;
const oneSize = (p: Piece) => p.product?.sizes[0] ?? "One Size";

function BuyAll({ open, pieces, onClose }: { open: boolean; pieces: Piece[]; onClose: () => void }) {
  const addToCart = useShop((s) => s.addToCart);
  const openPanel = useShop((s) => s.openPanel);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const needs = pieces.filter(needsSize);
  const ready = pieces.filter((p) => !needsSize(p));

  const label = (p: Piece, size: string) => {
    const cw = p.product?.colourways ?? [];
    return cw.length > 1 ? `${cw[0].name} / ${size}` : size;
  };
  const confirm = () => {
    if (needs.some((p) => !sizes[p.item.id])) {
      setTried(true);
      return;
    }
    ready.forEach((p) => addToCart(p.item, oneSize(p)));
    needs.forEach((p) => addToCart(p.item, label(p, sizes[p.item.id])));
    setSizes({});
    setTried(false);
    onClose();
    openPanel("cart");
  };

  return (
    <Drawer open={open} onClose={onClose} label="Select sizes">
      <div className="flex min-h-full flex-col text-[#262626]">
        <h2 className="text-[20px] font-normal leading-[26px] tracking-[1px]">Select sizes</h2>
        <p className="mt-2 text-[14px] font-light leading-[18px] text-[#6f6f6f]">Choose a size for each piece before adding them to your cart.</p>
        <ul className="mt-6 flex flex-col divide-y divide-[#e5e5e5]">
          {needs.map((p) => (
            <li key={p.item.id} className="flex gap-4 py-4">
              <div className="relative aspect-[432/550] w-20 shrink-0 bg-[#f2f2f2]">
                <Image src={p.item.image} alt="" fill sizes="80px" className="object-cover" style={{ objectPosition: p.item.pos ?? "top" }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] leading-5 tracking-[0.8px]">{p.item.name}</p>
                {p.item.price !== undefined && <p className="mt-1 text-[14px] font-light leading-[17px]">{formatPrice(p.item.price)}</p>}
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1" role="radiogroup" aria-label={`Size for ${p.item.name}`}>
                  {p.product?.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={sizes[p.item.id] === s}
                      onClick={() => setSizes((m) => ({ ...m, [p.item.id]: s }))}
                      className={cn(
                        "border p-[5px] text-[12px] tracking-[3px] lg:hover:border-[#262626]!",
                        sizes[p.item.id] === s ? "border-[#262626]!" : "border-transparent!",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {tried && !sizes[p.item.id] && <p className="mt-1 text-[12px] text-[#922222]">Please select a size</p>}
              </div>
            </li>
          ))}
        </ul>
        {ready.length > 0 && (
          <p className="mt-2 text-[12px] font-light leading-[14px] text-[#6f6f6f]">
            {ready.length} {ready.length === 1 ? "piece comes" : "pieces come"} in one size and will be added too.
          </p>
        )}
        <button
          type="button"
          onClick={confirm}
          className="mt-auto flex h-12 w-full items-center justify-center bg-[#262626] text-[12px] font-light uppercase tracking-[4px] text-white transition-colors duration-150 ease-in-out hover:bg-[#e5e5e5] hover:text-[#262626]"
        >
          Add to cart
        </button>
      </div>
    </Drawer>
  );
}

/* ------------------------------------------------------------------ */
/* bits                                                                 */

function MobileBar({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const io = new IntersectionObserver(([e]) => setHidden(e.isIntersecting));
    io.observe(footer);
    return () => io.disconnect();
  }, []);
  return (
    <div
      className={cn(
        "fixed inset-x-0 -bottom-px z-40 flex text-[#1a202c] transition-[opacity,visibility] duration-150 md:hidden",
        hidden ? "invisible opacity-0" : "visible opacity-100",
      )}
    >
      {children}
    </div>
  );
}

function ShareIcon({ solid }: { solid?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4">
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" fill="none" />
    </svg>
  );
}
function MailIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
      <path d="M3.5 6h17v12h-17zM4 6.5l8 6 8-6" />
    </svg>
  );
}
function ChatIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
      <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z" />
      <path d="M9.5 9.5c.3 2 2 3.7 4 4l1-1 1.5.8-.3 1.2c-3 .4-6.6-3.2-6.2-6.2l1.2-.3.8 1.5-1 1Z" />
    </svg>
  );
}
function PinIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M11 9.5c.3-1.5 3.5-1.8 4 .3.4 1.8-.8 4-2.6 3.6-1-.2-1.2-1-1.2-1M11.6 11l-1.6 7" />
    </svg>
  );
}
function FbIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-4.5v-6.5h2.2l.4-2.6h-2.6V10c0-.8.3-1.4 1.4-1.4h1.3V6.3a17 17 0 0 0-2-.1c-2 0-3.4 1.2-3.4 3.5v2.2H9.6v2.6h2.2V21H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4 4l16 16M20 4L4 20" />
    </svg>
  );
}
