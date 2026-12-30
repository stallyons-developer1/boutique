"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { catalog, similarTo } from "@/lib/catalog";
import { CONTACT, CONTACT_HOURS } from "@/lib/contact";
import { FREE_SHIPPING_FROM, MAX_QTY, lineAttrs, productForLine, shippingFor } from "@/lib/cartLine";
import { cartCount, cartSubtotal, useShop, type CartLine } from "@/lib/shopStore";
import { cn, formatPrice } from "@/lib/utils";
import { DetailsDrawer, ImageViewer, RemoveDialog } from "./CartDialogs";
import Suggested from "./Suggested";

/**
 * The cart, laid out after the reference boutique's: a table of pieces on the
 * left (white cards on a pale grey page) and the totals on the right, sticky
 * while the list scrolls. On phones the summary follows the list and the total
 * with PROCEED sits in a sheet fixed to the bottom, which steps aside when the
 * footer comes into view.
 *
 * Removing asks first; a removed piece then leaves a "was removed" notice in
 * its place for 10 seconds with CANCEL to put it back.
 */

const UNDO_MS = 10_000;

type Ghost = { line: CartLine; index: number };

export default function Cart() {
  const cart = useShop((s) => s.cart);
  const hydrated = useShop((s) => s.hydrated);
  const setQty = useShop((s) => s.setQty);
  const removeLine = useShop((s) => s.removeLine);
  const restoreLine = useShop((s) => s.restoreLine);

  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [confirm, setConfirm] = useState<CartLine | null>(null);
  const [details, setDetails] = useState<CartLine | null>(null);
  const [photos, setPhotos] = useState<CartLine | null>(null);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  const remove = (line: CartLine) => {
    setConfirm(null);
    const index = cart.findIndex((l) => l.key === line.key);
    removeLine(line.key);
    setGhosts((g) => [...g.filter((x) => x.line.key !== line.key), { line, index }]);
    clearTimeout(timers.current.get(line.key));
    timers.current.set(
      line.key,
      setTimeout(() => {
        timers.current.delete(line.key);
        setGhosts((g) => g.filter((x) => x.line.key !== line.key));
      }, UNDO_MS),
    );
  };
  const undo = (key: string) => {
    const ghost = ghosts.find((g) => g.line.key === key);
    clearTimeout(timers.current.get(key));
    timers.current.delete(key);
    setGhosts((g) => g.filter((x) => x.line.key !== key));
    if (ghost) restoreLine(ghost.line, ghost.index);
  };

  // removed pieces keep their place in the list while their notice shows
  const rows = useMemo(() => {
    const list: { line: CartLine; removed: boolean }[] = cart.map((line) => ({ line, removed: false }));
    const keys = new Set(cart.map((l) => l.key));
    [...ghosts]
      .filter((g) => !keys.has(g.line.key))
      .sort((a, b) => a.index - b.index)
      .forEach((g) => list.splice(Math.min(g.index, list.length), 0, { line: g.line, removed: true }));
    return list;
  }, [cart, ghosts]);

  const suggestions = useMemo(() => {
    const inCart = new Set(cart.map((l) => productForLine(l)?.slug));
    const base = cart.map(productForLine).find(Boolean);
    const pool = base ? [...similarTo(base, 20), ...catalog] : catalog;
    return pool.filter((p, i, a) => !inCart.has(p.slug) && a.indexOf(p) === i).slice(0, 6);
  }, [cart]);

  const count = cartCount(cart);
  const subtotal = cartSubtotal(cart);
  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;

  // wait for the saved cart before deciding it's empty
  if (!hydrated) return <div className="min-h-[70vh] bg-[#fafafa]" />;

  const empty = rows.length === 0;
  return (
    <div className="bg-white pb-[60px] pt-6 text-[#262626] desk:pt-10">
      <div className="bg-[#fafafa] p-4 desk:px-10 desk:py-8">
        <div className="mb-6 border-b border-[#d2d2d2]! pb-4 text-center desk:mb-0 desk:border-0 desk:pb-8 desk:text-left">
          <h1 className="text-[28px] font-normal leading-8 tracking-[1.1px]">
            {empty ? "Your cart is empty" : `Cart (${count} ${count === 1 ? "product" : "products"})`}
          </h1>
        </div>

        {empty ? (
          <div className="flex flex-col items-center gap-8 pb-10 pt-4 text-center desk:items-start desk:text-left">
            <p className="text-[16px] font-light leading-6">Pieces you add to your cart will appear here.</p>
            <Link
              href="/products"
              className="flex h-12 w-full max-w-[343px] items-center justify-center bg-[#262626] text-[12px] font-light uppercase tracking-[4px] text-white transition-colors duration-150 ease-in desk:hover:bg-[#e5e5e5] desk:hover:text-[#262626]"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="desk:flex desk:justify-between">
            <div className="desk:w-[58%]">
              <div className="mb-6 hidden bg-white p-4 text-[14px] capitalize leading-[21px] tracking-[0.6px] text-[#56575b] desk:flex">
                <span className="mr-5 w-[150px]">product</span>
                <span className="flex-1">description</span>
                <span className="w-[72px]">quantity</span>
                <span className="ml-6 w-[120px]">price</span>
              </div>
              <ul aria-label="Cart items">
                {rows.map(({ line, removed }) => (
                  <Item
                    key={line.key}
                    line={line}
                    removed={removed}
                    onQty={(q) => setQty(line.key, q)}
                    onRemove={() => setConfirm(line)}
                    onUndo={() => undo(line.key)}
                    onDetails={() => setDetails(line)}
                    onPhotos={() => setPhotos(line)}
                  />
                ))}
              </ul>
            </div>

            <div className="mt-6 desk:mt-0 desk:w-[32.1%]">
              <div className="desk:sticky desk:top-24">
                <Summary subtotal={subtotal} shipping={shipping} total={total} />
              </div>
            </div>
          </div>
        )}
      </div>

      <Suggested items={suggestions} />

      {!empty && <MobileTotalSheet total={total} />}

      <RemoveDialog line={confirm} onRemove={remove} onClose={() => setConfirm(null)} />
      <DetailsDrawer line={details} onClose={() => setDetails(null)} />
      <ImageViewer line={photos} onClose={() => setPhotos(null)} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* one piece                                                            */

function Item({
  line,
  removed,
  onQty,
  onRemove,
  onUndo,
  onDetails,
  onPhotos,
}: {
  line: CartLine;
  removed: boolean;
  onQty: (q: number) => void;
  onRemove: () => void;
  onUndo: () => void;
  onDetails: () => void;
  onPhotos: () => void;
}) {
  const a = lineAttrs(line);
  const p = productForLine(line);
  const colour = a.colour ?? p?.colourways[0]?.name;
  const price = formatPrice((line.price ?? 0) * line.qty);

  return (
    <li className="border-b border-[#d2d2d2]!">
      <div className="relative my-6">
        <div className="flex bg-white px-2 py-4 desk:p-4" inert={removed} aria-hidden={removed}>
          {/* photo: opens the full-screen viewer */}
          <div className="mr-5 w-[106px] shrink-0 desk:w-[150px]">
            <button type="button" onClick={onPhotos} aria-label={`View photos of ${line.name}`} className="relative block aspect-[150/191] w-full bg-[#efedea]">
              <Image src={line.image} alt="" fill sizes="(min-width: 1200px) 150px, 106px" className="object-cover" style={{ objectPosition: line.pos ?? "center" }} />
              <span className="absolute right-2 top-2 text-[#262626]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M15.5 15.5L20 20M10.5 8v5M8 10.5h5" />
                </svg>
              </span>
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              {p && <span className="text-[10px] leading-4 tracking-[0.4px] text-[#6f6f6f]">SKU: {p.sku}</span>}
              <DeleteButton onClick={onRemove} name={line.name} className="ml-auto desk:hidden" />
            </div>
            <div className="pb-[19.2px] pt-[4.8px]">
              <button type="button" onClick={onDetails} className="text-left">
                <h2 className="mb-2 text-[18px] font-normal leading-7 desk:text-[24px]">{line.name}</h2>
              </button>
            </div>
            <div className="text-[14px] font-light leading-[18px] desk:text-[16px] desk:leading-5">
              {colour && <span className="desk:block">Color: {colour}</span>}
              <span className="before:px-2.5 before:text-[14px] before:text-[#d2d2d2] before:content-['|'] desk:mt-[9.6px] desk:block desk:before:content-none">
                Size: {a.size}
              </span>
            </div>

            {/* phones: quantity and price under the description */}
            <div className="my-[9.6px] flex flex-col items-start gap-3 desk:hidden">
              <Qty qty={line.qty} onChange={onQty} name={line.name} compact />
              <span className="text-[16px] leading-6">{price}</span>
            </div>

            <div className="mt-3 desk:mt-[28.8px]">
              <button type="button" onClick={onDetails} className="inline-flex items-center gap-2.5 text-[14px] leading-[18px] text-[#56575b]">
                Product details
                <svg width="10" height="18" viewBox="0 0 10 18" fill="none" stroke="#262626" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1.5 1.5L8.5 9l-7 7.5" />
                </svg>
              </button>
            </div>
          </div>

          {/* desktop: quantity and price columns */}
          <div className="my-[9.6px] hidden w-[216px] shrink-0 items-center desk:flex">
            <Qty qty={line.qty} onChange={onQty} name={line.name} />
            <div className="ml-6 flex items-center">
              <span className="text-[16px] leading-6">{price}</span>
              <DeleteButton onClick={onRemove} name={line.name} className="ml-[15px]" />
            </div>
          </div>
        </div>

        {removed && (
          <div className="absolute inset-0 z-[1] flex flex-col justify-center border-b border-[#d2d2d2]! bg-[#fafafa] px-4 text-center text-[16px] leading-5">
            <p role="alert">
              <button type="button" onClick={onUndo} className="mb-2 block w-full uppercase text-[#922222] underline desk:hidden">
                Cancel
              </button>
              Product {line.name} was removed from the cart{" "}
              <button type="button" onClick={onUndo} className="hidden text-[#922222] underline desk:inline">
                Cancel
              </button>
            </p>
          </div>
        )}
      </div>
    </li>
  );
}

function Qty({ qty, onChange, name, compact }: { qty: number; onChange: (q: number) => void; name: string; compact?: boolean }) {
  const btn = "grid h-full w-[13px] place-items-center text-[#262626] disabled:text-[#c4c4c4] disabled:cursor-default";
  return (
    <div className={cn("flex items-center border border-[#e5e5e5]! px-1", compact ? "h-[35px]" : "h-11")}>
      <button type="button" aria-label={`Decrease quantity of ${name}`} disabled={qty <= 1} onClick={() => onChange(qty - 1)} className={btn}>
        <svg width="13" height="13" viewBox="0 0 13 13" stroke="currentColor" strokeWidth="1.1">
          <path d="M1 6.5h11" />
        </svg>
      </button>
      <span aria-live="polite" aria-label={`Quantity ${qty}`} className={cn("min-w-1 text-center text-[12px] leading-none", compact ? "mx-2" : "mx-4")}>
        {qty}
      </span>
      <button type="button" aria-label={`Increase quantity of ${name}`} disabled={qty >= MAX_QTY} onClick={() => onChange(qty + 1)} className={btn}>
        <svg width="13" height="13" viewBox="0 0 13 13" stroke="currentColor" strokeWidth="1.1">
          <path d="M1 6.5h11M6.5 1v11" />
        </svg>
      </button>
    </div>
  );
}

function DeleteButton({ onClick, name, className }: { onClick: () => void; name: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Remove ${name} from the cart`} className={cn("text-[#262626]", className)}>
      <svg width="16" height="17" viewBox="0 0 16 17" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M1 3.5h14M5.5 3.5V1.5h5v2M2.8 3.5l.9 12h8.6l.9-12M6 6.5v6.5M8 6.5v6.5M10 6.5v6.5" />
      </svg>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* summary                                                              */

function Summary({ subtotal, shipping, total }: { subtotal: number; shipping: number; total: number }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between border-b border-[#d2d2d2]! pb-2">
        <span className="text-[18px] leading-7">Subtotal</span>
        <span className="text-[14px] font-light leading-[18px]">{formatPrice(subtotal)}</span>
      </div>
      <div>
        <div className="flex justify-between text-[14px] leading-[18px]">
          <span>Shipping Times and Costs</span>
          <span>{shipping ? formatPrice(shipping) : "Free"}</span>
        </div>
        <span className="text-[12px] font-light leading-[14px]">3 to 5 working days after receipt of order confirmation</span>
      </div>

      <DiscountCode />

      {/* phones repeat the total here; the sheet below carries PROCEED */}
      <div className="mt-4 border-t border-[#d2d2d2]! pt-4">
        <TotalRow total={total} />
        <Link
          href="/checkout"
          className="mt-4 hidden h-12 w-full items-center justify-center bg-[#262626] text-[12px] font-light uppercase leading-[14px] tracking-[4px] text-white transition-colors duration-150 ease-in desk:flex desk:hover:bg-[#e5e5e5] desk:hover:text-[#262626]"
        >
          Proceed
        </Link>
      </div>

      <div className="mt-6">
        <h3 className="py-4 text-[14px] font-normal uppercase leading-[18px] text-[#6f6f6f]">Payment options</h3>
        <ul className="flex gap-1" aria-label="Accepted payments">
          <li>
            <PayBadge label="Visa">
              <text x="14" y="13.6" textAnchor="middle" fontSize="8" fontWeight="700" fontStyle="italic" fill="#1a1f71" fontFamily="Arial, sans-serif">
                VISA
              </text>
            </PayBadge>
          </li>
          <li>
            <PayBadge label="Mastercard">
              <circle cx="11.5" cy="10" r="5" fill="#eb001b" />
              <circle cx="16.5" cy="10" r="5" fill="#f79e1b" fillOpacity="0.9" />
            </PayBadge>
          </li>
          <li>
            <PayBadge label="Cash on delivery">
              <text x="14" y="13" textAnchor="middle" fontSize="7" fontWeight="600" fill="#262626" fontFamily="Arial, sans-serif">
                COD
              </text>
            </PayBadge>
          </li>
        </ul>
      </div>

      <div className="border-b border-[#d2d2d2]! py-4">
        <p className="flex items-center gap-2.5 pb-4 text-[14px] font-light leading-[18px] text-[#6f6f6f]">
          <BoxIcon />
          <span>
            We offer free shipping on all orders over <strong className="font-normal text-[#262626]">{formatPrice(FREE_SHIPPING_FROM)}</strong>.
          </span>
        </p>
        <p className="flex items-center gap-2.5 text-[14px] font-light leading-[18px] text-[#6f6f6f]">
          <ReturnIcon />
          <span>
            You have <strong className="font-normal text-[#262626]">14 days</strong> from delivery to return or exchange any unworn piece,
            free of charge.
          </span>
        </p>
      </div>

      <Help />
    </div>
  );
}

function TotalRow({ total }: { total: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[18px] leading-7">
        Total <sup className="text-[14px] font-light text-[#6f6f6f]">Taxes inc.</sup>
      </span>
      <span className="text-[14px] font-light leading-[18px]">{formatPrice(total)}</span>
    </div>
  );
}

function PayBadge({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" role="img" aria-label={label} className="mt-[3px]">
      <rect x="0.5" y="0.5" width="27" height="19" rx="2" fill="#fff" stroke="#d2d2d2" />
      {children}
    </svg>
  );
}

/**
 * Discount code field. There are no codes yet, so any code is reported as not
 * valid; an empty field asks for one.
 */
function DiscountCode() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="pt-4">
      <label htmlFor="coupon" className="block pb-1 text-[14px] font-light leading-[18px] tracking-[0.6px]">
        Discount Code
      </label>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setError(code.trim() ? "This discount code is not valid." : "Please enter a discount code.");
        }}
      >
        <div className="flex gap-4">
          <input
            id="coupon"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError("");
            }}
            placeholder="Enter your Discount code"
            aria-invalid={!!error}
            aria-describedby={error ? "coupon-error" : undefined}
            className={cn(
              "h-10 min-w-0 flex-1 rounded-none border bg-white px-4 text-[16px] font-light leading-5 tracking-[0.6px] text-[#262626] outline-none transition-[border-color] duration-150 ease-in placeholder:text-[#989898] focus:border-[#262626]!",
              error ? "border-[#922222]!" : "border-[#d2d2d2]!",
            )}
          />
          <button
            type="submit"
            className="h-10 w-[90px] shrink-0 border border-[#262626]! text-[14px] font-light uppercase leading-[14px] tracking-[4px] text-[#262626] transition-colors duration-150 ease-in desk:hover:bg-[#262626] desk:hover:text-white"
          >
            Apply
          </button>
        </div>
        <p id="coupon-error" role="alert" className="min-h-2 pt-2 text-[12px] leading-[14px] text-[#922222]">
          {error}
        </p>
      </form>
    </div>
  );
}

/** "MAY WE HELP YOU?" — opens with a slide (400ms) to the client-service contacts */
function Help() {
  const [open, setOpen] = useState(false);
  const links = [
    { label: "WhatsApp", href: CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}` : undefined, icon: "M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z" },
    { label: "Call us", href: CONTACT.phone ? `tel:${CONTACT.phone}` : undefined, icon: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" },
    { label: "Contact us by e-mail", href: CONTACT.email ? `mailto:${CONTACT.email}` : undefined, icon: "M3 6h18v12H3zM3.5 6.5l8.5 6.5 8.5-6.5" },
  ];
  return (
    <div className="border-b border-[#d2d2d2]! pb-6 pt-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="cart-help"
        onClick={() => setOpen(!open)}
        className="relative flex w-full items-center text-left"
      >
        <h3 className="text-[18px] font-light leading-7">MAY WE HELP YOU?</h3>
        <svg className="absolute right-[15px] desk:right-8" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
          <path d="M4 12h16" />
          {!open && <path d="M12 4v16" />}
        </svg>
      </button>
      <div
        id="cart-help"
        className={cn("grid transition-[grid-template-rows] duration-[400ms] ease-in-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
      >
        <div className="overflow-hidden" inert={!open}>
          <p className="mb-3 pt-4 text-[14px] font-light leading-[21px]">{CONTACT_HOURS}</p>
          <ul>
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href} target={l.href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="mb-4 flex items-center gap-4">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
                    <path d={l.icon} />
                  </svg>
                  <span className="text-[14px] font-light leading-6 tracking-[0.6px] underline">{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** phones: total + PROCEED in a sheet on the bottom edge, hidden while the footer shows */
function MobileTotalSheet({ total }: { total: number }) {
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
        "fixed inset-x-0 bottom-0 z-40 rounded-t-2xl bg-white px-4 pb-4 pt-2 shadow-[3px_2px_10px_rgba(0,0,0,0.16)] transition-[opacity,visibility] duration-150 ease-in desk:hidden",
        hidden ? "invisible opacity-0" : "visible opacity-100",
      )}
    >
      <TotalRow total={total} />
      <Link
        href="/checkout"
        className="mt-4 flex h-12 w-full items-center justify-center bg-[#262626] text-[12px] font-light uppercase leading-[14px] tracking-[4px] text-white"
      >
        Proceed
      </Link>
    </div>
  );
}

function BoxIcon() {
  return (
    <svg className="shrink-0 text-[#262626]" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round">
      <path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
      <path d="M3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6" />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg className="shrink-0 text-[#262626]" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}
