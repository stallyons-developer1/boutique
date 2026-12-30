"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn, formatPrice } from "@/lib/utils";
import { useLookStore } from "@/lib/lookStore";
import { getLookProduct } from "@/lib/lookProducts";
import {
  cartCount,
  cartSubtotal,
  sessionTitle,
  useShop,
  type HistoryEntry,

  type Session,
  type ShopItem,
} from "@/lib/shopStore";

/**
 * The header's three side panels: My Journey (history), My Wishlist and My
 * Selection (cart), plus the small bag preview under the cart icon.
 *
 * Like the reference boutique, each panel is a dark frosted card that grows
 * out of the button that opened it (a clip-path from the button's circle to
 * the full card, 500ms ease-out-quint; content fades in after 200ms; closing
 * is a quick 200ms reverse). On phones the card fills the screen above the
 * prompt bar; from md up it is 480px wide and its close button sits exactly
 * over the header icon, so the icon seems to turn into the ✕. Click outside
 * or Esc closes it. Only one panel is open at a time (see shopStore).
 */

const EASE_QUINT = "cubic-bezier(0.22,1,0.36,1)";
const EASE_FADE = "cubic-bezier(0.17,0.17,0.25,1)";

type Kind = "history" | "wishlist" | "cart";

/** the header button that toggles `kind` and is on screen right now */
function triggerOf(kind: Kind) {
  return [...document.querySelectorAll<HTMLElement>(`[data-panel-trigger="${kind}"]`)].find(
    (el) => el.offsetParent !== null,
  );
}

function PanelShell({
  kind,
  label,
  title,
  children,
  footer,
}: {
  kind: Kind;
  label: string;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const open = useShop((s) => s.panel === kind);
  const closePanel = useShop((s) => s.closePanel);
  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const fromRef = useRef("inset(0 round 24px)");
  const shownRef = useRef(false);

  // open / close animation (Web Animations, so no extra renders)
  useEffect(() => {
    const root = rootRef.current;
    const bg = bgRef.current;
    const inner = innerRef.current;
    if (!root || !bg || !inner) return;
    const desktop = window.matchMedia("(min-width: 768px)").matches;
    const radius = desktop ? 16 : 8;
    const to = `inset(0px 0px 0px 0px round ${radius}px)`;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (open) {
      const trig = triggerOf(kind);
      // desktop: park the card so its ✕ (28px in from the corner) is centred on the icon
      if (desktop && trig) {
        const r = trig.getBoundingClientRect();
        root.style.right = `${Math.max(8, window.innerWidth - (r.left + r.width / 2) - 28)}px`;
        root.style.top = `${Math.max(8, r.top + r.height / 2 - 28)}px`;
      } else {
        root.style.right = "";
        root.style.top = "";
      }
      root.style.visibility = "visible";
      root.inert = false;
      shownRef.current = true;

      // start as a circle where the button is (clamped inside the card)
      const p = bg.getBoundingClientRect();
      let from = `inset(4px 4px calc(100% - 52px) calc(100% - 52px) round 24px)`;
      if (trig && !desktop) {
        const r = trig.getBoundingClientRect();
        const pad = 12;
        const clamp = (v: number, max: number) => Math.min(Math.max(v, 0), max);
        const t = clamp(r.top - pad - p.top, p.height - 48);
        const l = clamp(r.left - pad - p.left, p.width - 48);
        const size = Math.max(r.width, r.height) + pad * 2;
        from = `inset(${t}px ${Math.max(0, p.width - l - size)}px ${Math.max(0, p.height - t - size)}px ${l}px round 24px)`;
      }
      fromRef.current = from;
      bg.animate([{ clipPath: from, opacity: 0 }, { clipPath: to, opacity: 1 }], {
        duration: reduce ? 1 : 500,
        easing: EASE_QUINT,
        fill: "both",
      });
      inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 200, delay: reduce ? 0 : 200, fill: "both" });
    } else if (shownRef.current) {
      shownRef.current = false;
      root.inert = true;
      inner.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: "both" });
      const a = bg.animate([{ clipPath: to, opacity: 1 }, { clipPath: fromRef.current, opacity: 0 }], {
        duration: 200,
        easing: EASE_QUINT,
        fill: "both",
      });
      a.onfinish = () => {
        if (!shownRef.current) root.style.visibility = "hidden";
      };
    }
  }, [open, kind]);

  // click outside / Esc closes (the header buttons toggle on their own)
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      if (rootRef.current?.contains(t) || t.closest("[data-panel-trigger], dialog")) return;
      closePanel(kind);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) closePanel(kind);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, kind, closePanel]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label={label}
      className="fixed inset-2 bottom-36 z-[60] flex items-start text-white md:left-auto md:right-[120px] md:top-8"
      style={{ visibility: "hidden" }}
    >
      <div className="relative flex max-h-full min-h-full w-full flex-col md:min-h-[min(100%,632px)] md:w-[480px]">
        <div ref={bgRef} className="absolute inset-0 rounded-lg bg-black/50 backdrop-blur-3xl md:rounded-2xl" style={{ opacity: 0 }} />
        <div ref={innerRef} className="relative flex min-h-0 flex-1 flex-col gap-2 py-4 md:pb-6 md:pt-5" style={{ opacity: 0 }}>
          <p className="px-4 pr-14 text-[12px] uppercase leading-[14px] text-white/70 md:px-6">{title}</p>
          <div
            className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-y-contain [scrollbar-width:none] md:pb-4 [&::-webkit-scrollbar]:hidden"
            style={{
              maskImage: "linear-gradient(to bottom, transparent, #000 16px, #000 calc(100% - 16px), transparent)",
              WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 16px, #000 calc(100% - 16px), transparent)",
            }}
          >
            {children}
          </div>
          {footer && <div className="flex flex-wrap justify-center gap-2 px-4 md:justify-end md:px-6">{footer}</div>}
        </div>
        <button
          type="button"
          onClick={() => closePanel(kind)}
          aria-label={`Close ${label}`}
          className="group/x absolute -right-1 -top-1 grid size-12 place-items-center rounded-full md:right-1 md:top-1"
        >
          <span aria-hidden className="absolute inset-0 rounded-full bg-white opacity-0 transition-opacity duration-300 group-hover/x:opacity-10" />
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}

/* ---------- shared bits ---------- */

function PanelBtn({
  children,
  onClick,
  href,
  primary,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  primary?: boolean;
}) {
  const cls = cn(
    "grid h-12 place-items-center whitespace-nowrap rounded-full px-4 text-[15px] font-light transition-colors duration-300",
    primary ? "bg-white text-[#303030] hover:bg-[#ece8e3]" : "bg-white/10 text-white hover:bg-white/20",
  );
  if (href)
    return (
      <Link href={href} onClick={onClick} className={cls}>
        {children}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

function Thumb({ item, className }: { item: ShopItem; className?: string }) {
  return (
    <span className={cn("relative block aspect-[3/4] flex-none overflow-hidden rounded-lg bg-white/10", className)}>
      <Image src={item.image} alt="" fill sizes="80px" className="object-cover" style={{ objectPosition: item.pos }} draggable={false} />
    </span>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 py-16 text-center [animation:note-in_600ms_cubic-bezier(0.22,1,0.36,1)_300ms_both]">
      <p className="font-serif text-[24px] leading-[28px]">{title}</p>
      <p className="max-w-[28ch] text-[13px] leading-[18px] text-white/60">{text}</p>
    </div>
  );
}

/** Confirm dialog (native <dialog>: focus trap + Esc for free). */
function ConfirmDialog({
  dialogRef,
  title,
  body,
  onConfirm,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  title: string;
  body: ReactNode;
  onConfirm: () => void;
}) {
  return (
    <dialog
      ref={dialogRef}
      onClose={(e) => {
        if (e.currentTarget.returnValue === "confirm") onConfirm();
      }}
      className="m-auto w-[calc(100%-40px)] max-w-[548px] rounded-2xl bg-black/30 p-6 text-white opacity-0 backdrop-blur-3xl transition-all transition-discrete duration-100 backdrop:bg-black/30 backdrop:opacity-0 backdrop:backdrop-blur-lg backdrop:transition-opacity backdrop:transition-discrete backdrop:duration-100 open:translate-y-0 open:opacity-100 open:duration-300 open:backdrop:opacity-100 open:backdrop:duration-300 starting:open:translate-y-4 starting:open:opacity-0 starting:open:backdrop:opacity-0 md:w-[calc(100%-80px)]"
    >
      <form method="dialog" className="flex flex-col gap-8">
        <p className="text-[18px] leading-6">{title}</p>
        <p className="text-pretty text-[15px] font-light leading-[20px] text-white/85">{body}</p>
        <div className="flex justify-center gap-4 lg:justify-end">
          <button value="cancel" autoFocus className="h-12 rounded-full bg-white/10 px-4 text-[15px] font-light transition-colors hover:bg-white/20">
            Cancel
          </button>
          <button value="confirm" className="h-12 rounded-full bg-white px-4 text-[15px] font-light text-[#303030] transition-colors hover:bg-[#ece8e3]">
            Delete
          </button>
        </div>
      </form>
    </dialog>
  );
}

/* ---------- My Journey (history) ---------- */

function HistoryPanel() {
  const sessions = useShop((s) => s.sessions);
  const removeSession = useShop((s) => s.removeSession);
  const clearHistory = useShop((s) => s.clearHistory);
  const newSession = useShop((s) => s.newSession);
  const closePanel = useShop((s) => s.closePanel);
  const [active, setActive] = useState<string | null>(null);
  const [pending, setPending] = useState<Session | "all" | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // newest session open by default
  const openId = active === null ? sessions[0]?.id : active;

  const askDelete = (what: Session | "all") => {
    setPending(what);
    dialogRef.current?.showModal();
  };

  const start = () => {
    newSession();
    closePanel();
    window.dispatchEvent(new CustomEvent("ai-fill", { detail: "" }));
  };

  return (
    <>
      <PanelShell
        kind="history"
        label="My Journey"
        title="My Journey"
        footer={
          <>
            {sessions.length > 0 && <PanelBtn onClick={() => askDelete("all")}>Delete all</PanelBtn>}
            <PanelBtn primary onClick={start}>
              {sessions.length ? "New session" : "Start a new session"}
            </PanelBtn>
          </>
        }
      >
        {sessions.length === 0 ? (
          <Empty title="Your journey starts here" text="What you ask and the pieces you open will be kept here, grouped by session." />
        ) : (
          <ol className="divide-y divide-white/30">
            {sessions.map((s) => (
              <SessionRow
                key={s.id}
                session={s}
                open={openId === s.id}
                onToggle={() => setActive(openId === s.id ? "" : s.id)}
                onDelete={() => askDelete(s)}
              />
            ))}
          </ol>
        )}
      </PanelShell>
      <ConfirmDialog
        dialogRef={dialogRef}
        title={pending === "all" ? "Delete all sessions?" : "Delete session?"}
        body={
          pending === "all" ? (
            "By proceeding, you will delete your whole journey."
          ) : (
            <>
              By proceeding, you will delete <b className="font-medium">{pending ? sessionTitle(pending) : ""}</b>.
            </>
          )
        }
        onConfirm={() => {
          if (pending === "all") clearHistory();
          else if (pending) removeSession(pending.id);
          setPending(null);
        }}
      />
    </>
  );
}

function when(at: number) {
  const d = new Date(at);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { day: "numeric", month: "short" });
}

function SessionRow({
  session,
  open,
  onToggle,
  onDelete,
}: {
  session: Session;
  open: boolean;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const closePanel = useShop((s) => s.closePanel);
  const openProduct = useLookStore((s) => s.openProduct);

  const select = (e: HistoryEntry) => {
    closePanel();
    if (e.kind === "prompt") {
      window.dispatchEvent(new CustomEvent("ai-fill", { detail: e.text }));
    } else if (pathname === "/" && getLookProduct(e.item.id)) {
      openProduct(e.item.id);
    } else {
      router.push(e.item.href ?? "/products");
    }
  };

  // the session's pieces, newest first, shown as a strip under the title
  const pieces = session.entries.flatMap((e) => (e.kind === "product" ? [e.item] : []));

  return (
    <li className="relative">
      <div className="flex items-center gap-2 px-4 py-3 md:px-6">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 flex-col items-start gap-1 py-1 text-left">
          <span className="w-full truncate text-[17px] leading-[22px]">{sessionTitle(session)}</span>
          <span className="text-[12px] leading-[14px] text-white/50">
            {when(session.startedAt)} · {session.entries.length} {session.entries.length === 1 ? "step" : "steps"}
          </span>
        </button>
        <button type="button" onClick={onDelete} aria-label={`Delete ${sessionTitle(session)}`} className="group/d relative grid size-10 flex-none place-items-center rounded-full text-white/70 hover:text-white">
          <span aria-hidden className="absolute inset-0 rounded-full bg-white opacity-0 transition-opacity group-hover/d:opacity-10" />
          <TrashIcon />
        </button>
        <button type="button" onClick={onToggle} aria-label={open ? "Collapse" : "Expand"} className="-mr-1 grid size-10 flex-none place-items-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={cn("transition-transform duration-300", open ? "-rotate-90" : "rotate-90")}>
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      {/* chapters: height eases open/closed */}
      <div className={cn("grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="min-h-0 overflow-hidden" inert={!open}>
          {pieces.length > 0 && (
            <div className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] md:px-6 [&::-webkit-scrollbar]:hidden">
              {pieces.slice(0, 8).map((p, i) => (
                <button key={p.id + i} type="button" onClick={() => select({ id: "", at: 0, kind: "product", text: p.name, item: p })} aria-label={p.name}>
                  <Thumb item={p} className="w-12" />
                </button>
              ))}
            </div>
          )}
          <ol className="bg-white/5">
            {session.entries.map((e) => (
              <li key={e.id} className="relative after:pointer-events-none after:absolute after:inset-x-4 after:top-0 after:h-px after:bg-white/15 md:after:inset-x-6">
                <button type="button" onClick={() => select(e)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5 md:px-6">
                  <span className="grid size-6 flex-none place-items-center text-white/50">{e.kind === "prompt" ? <PromptIcon /> : <EyeIcon />}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-light leading-[18px]">{e.text}</span>
                  <span className="flex-none text-[12px] text-white/40">{when(e.at)}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </li>
  );
}

/* ---------- My Wishlist ---------- */

function WishlistPanel() {
  const wishlist = useShop((s) => s.wishlist);
  const removeWish = useShop((s) => s.removeWish);
  const addToCart = useShop((s) => s.addToCart);
  const closePanel = useShop((s) => s.closePanel);

  return (
    <PanelShell
      kind="wishlist"
      label="My Wishlist"
      title={`My Wishlist${wishlist.length ? ` (${wishlist.length})` : ""}`}
      footer={
        wishlist.length === 0 ? (
          <PanelBtn primary href="/products" onClick={() => closePanel()}>
            Explore the collection
          </PanelBtn>
        ) : (
          <div className="flex w-full justify-center md:justify-end">
            <PanelBtn primary href="/wishlist" onClick={() => closePanel()}>
              View wishlist
            </PanelBtn>
          </div>
        )
      }
    >
      {wishlist.length === 0 ? (
        <Empty title="Nothing saved yet" text="Tap the heart on any piece to keep it here." />
      ) : (
        <ul className="grid grid-cols-2 gap-x-2 gap-y-5 px-4 pt-2 md:px-6">
          {wishlist.map((w) => (
            <li key={w.id} className="flex flex-col gap-2">
              <div className="relative">
                <Link href={w.href ?? "/products"} onClick={() => closePanel()} aria-label={w.name}>
                  <Thumb item={w} className="w-full" />
                </Link>
                <button
                  type="button"
                  onClick={() => removeWish(w.id)}
                  aria-label={`Remove ${w.name} from wishlist`}
                  className="absolute bottom-2 right-2 grid size-7 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md"
                >
                  <HeartGlyph filled size={13} />
                </button>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="line-clamp-2 text-[15px] font-light leading-[18px]">{w.name}</span>
                {w.price !== undefined && <span className="text-[13px] text-white/70">{formatPrice(w.price)}</span>}
              </div>
              <button
                type="button"
                onClick={() => addToCart(w)}
                className="h-9 self-start rounded-full bg-white/10 px-3 text-[13px] font-light transition-colors hover:bg-white/20"
              >
                Add to cart
              </button>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}

/* ---------- My Selection (cart) ---------- */

function CartPanel() {
  const cart = useShop((s) => s.cart);
  const setQty = useShop((s) => s.setQty);
  const removeLine = useShop((s) => s.removeLine);
  const closePanel = useShop((s) => s.closePanel);
  const count = cartCount(cart);

  return (
    <PanelShell
      kind="cart"
      label="My Selection"
      title={`My Selection${count ? ` (${count})` : ""}`}
      footer={
        cart.length === 0 ? (
          <PanelBtn primary href="/products" onClick={() => closePanel()}>
            Explore the collection
          </PanelBtn>
        ) : (
          <div className="flex w-full flex-col gap-3">
            <div className="flex items-baseline justify-between text-[15px] font-light">
              <span className="text-white/70">Subtotal</span>
              <span>{formatPrice(cartSubtotal(cart))}</span>
            </div>
            <div className="flex justify-center gap-2 md:justify-end">
              <PanelBtn href="/cart" onClick={() => closePanel()}>
                View bag
              </PanelBtn>
              <PanelBtn primary href="/checkout" onClick={() => closePanel()}>
                Checkout
              </PanelBtn>
            </div>
          </div>
        )
      }
    >
      {cart.length === 0 ? (
        <Empty title="Your selection is empty" text="Pieces you add to the cart will wait for you here." />
      ) : (
        <ul className="divide-y divide-white/15">
          {cart.map((l) => (
            <li key={l.key} className="flex gap-3 px-4 py-3 md:px-6">
              <Link href={l.href ?? "/products"} onClick={() => closePanel()} aria-label={l.name}>
                <Thumb item={l} className="w-16" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="line-clamp-2 text-[15px] font-light leading-[18px]">{l.name}</span>
                  <button type="button" onClick={() => removeLine(l.key)} aria-label={`Remove ${l.name}`} className="-mr-2 -mt-2 grid size-8 flex-none place-items-center text-white/60 hover:text-white">
                    <CloseIcon small />
                  </button>
                </div>
                <span className="text-[13px] text-white/60">{l.size ? `Size ${l.size}` : "One size"}</span>
                <div className="mt-auto flex items-center justify-between pt-1">
                  <div className="flex items-center rounded-full bg-white/10">
                    <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label="Decrease" className="grid size-8 place-items-center">
                      −
                    </button>
                    <span className="w-6 text-center text-[13px]">{l.qty}</span>
                    <button type="button" onClick={() => setQty(l.key, l.qty + 1)} aria-label="Increase" className="grid size-8 place-items-center">
                      +
                    </button>
                  </div>
                  {l.price !== undefined && <span className="text-[13px]">{formatPrice(l.price * l.qty)}</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PanelShell>
  );
}

/* ---------- bag preview under the cart icon ---------- */

/**
 * Up to five thumbnails (+N for the rest) in a small frosted strip. Shows
 * while the pointer is over the cart icon (as on the reference), and briefly
 * after every add-to-cart so phones get the same confirmation.
 */
export function CartPreview({ hover }: { hover: boolean }) {
  const cart = useShop((s) => s.cart);
  const panel = useShop((s) => s.panel);
  const pulse = useShop((s) => s.cartPulse);
  const [flash, setFlash] = useState(0);
  const seen = useRef(pulse);

  useEffect(() => {
    if (pulse === seen.current) return;
    seen.current = pulse;
    const on = window.setTimeout(() => setFlash((n) => n + 1), 0);
    const off = window.setTimeout(() => setFlash(0), 2600);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
  }, [pulse]);

  const show = cart.length > 0 && panel === null && (hover || flash > 0);
  const first = cart.slice(0, 5);
  const more = Math.max(0, cart.length - 5);

  return (
    <div
      aria-hidden={!show}
      className="pointer-events-none fixed right-4 top-16 z-[55] text-white sm:right-12 sm:top-[88px]"
      style={{
        opacity: show ? 1 : 0,
        transform: show ? "translateY(0)" : "translateY(-8px)",
        transition: show ? `opacity 300ms ${EASE_FADE}, transform 300ms ${EASE_FADE}` : "opacity 100ms linear, transform 0s 100ms",
      }}
    >
      <div className="absolute inset-0 rounded-2xl bg-black/40 backdrop-blur-3xl" />
      <div className="relative flex gap-2 p-3">
        {first.map((l) => (
          <Thumb key={l.key} item={l} className="w-14" />
        ))}
        {more > 0 && (
          <span className="grid aspect-[3/4] w-14 place-items-center rounded-lg border border-white/20! text-[12px]">+{more}</span>
        )}
      </div>
    </div>
  );
}

/* ---------- mount ---------- */

export default function HeaderPanels() {
  // read the saved wishlist / cart / history once on the client
  useEffect(() => {
    void useShop.persist.rehydrate();
  }, []);

  // close panels on navigation
  const pathname = usePathname();
  const closePanel = useShop((s) => s.closePanel);
  useEffect(() => {
    closePanel();
  }, [pathname, closePanel]);

  return (
    <>
      <HistoryPanel />
      <WishlistPanel />
      <CartPanel />
    </>
  );
}

/* ---------- icons ---------- */

export function HeartGlyph({ filled, size = 16 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M12 20s-7-4.5-9.5-9A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9.5 5c-2.5 4.5-9.5 9-9.5 9Z" />
    </svg>
  );
}

function CloseIcon({ small }: { small?: boolean }) {
  const s = small ? 14 : 20;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="relative">
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="6" y1="18" x2="18" y2="6" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="relative">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  );
}

function PromptIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 5h16v11H9l-5 4V5Z" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

