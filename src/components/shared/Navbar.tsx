"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/Logo";
import { useScrolled } from "@/lib/useScrolled";
import { useShop } from "@/lib/shopStore";
import { rehydrateAccount, useAccount } from "@/lib/accountStore";
import HeaderPanels, { CartPreview } from "@/components/shared/HeaderPanels";
import LoginDrawer from "@/components/shared/LoginDrawer";
import SearchPanel, { SearchIcon } from "@/components/search/SearchPanel";

const links = [
  { href: "/products", label: "Shop" },
  { href: "/products", label: "New In" },
  { href: "#", label: "Collections" },
  { href: "#", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  // menu, history, wishlist and cart share one "open panel" slot, so opening
  // one closes the others (as on the reference)
  const panel = useShop((s) => s.panel);
  const togglePanel = useShop((s) => s.togglePanel);
  const closePanel = useShop((s) => s.closePanel);

  // signed in → the person icon opens /account, otherwise the log in drawer
  const router = useRouter();
  const signedIn = useAccount((s) => s.signedIn);
  useEffect(rehydrateAccount, []);
  const menuOpen = panel === "menu";
  // from md up the search drops under the header, which turns white meanwhile
  const searchOpen = panel === "search";
  const closeMenu = useCallback(() => closePanel("menu"), [closePanel]);
  const hasWish = useShop((s) => s.wishlist.length > 0);
  const hasCart = useShop((s) => s.cart.length > 0);
  const [cartHover, setCartHover] = useState(false);
  const scrolled = useScrolled();

  // header heart gives a small bump when a "liked" heart lands on it (see flyHeart)
  const heartRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const bump = () =>
      heartRef.current?.animate(
        [{ transform: "scale(1)" }, { transform: "scale(0.8)", offset: 0.1 }, { transform: "scale(1)" }],
        { duration: 220, easing: "ease-out" },
      );
    window.addEventListener("wishlist-bump", bump);
    return () => window.removeEventListener("wishlist-bump", bump);
  }, []);

  // compact = scrolled OR not on the home hero
  const compact = scrolled || !isHome;

  // checkout has its own minimal header (logo only), like the reference
  if (pathname === "/checkout") return null;

  return (
    <>
      <header
        className={cn(
          // the gradient spans the full width; the content stays within 1600px
          "pointer-events-none fixed bg-transparent bg-[linear-gradient(#00000099,_#ffffff00)] text-white inset-x-0 top-0 z-50 transition-all duration-300",
          searchOpen && "md:bg-white md:bg-none md:text-[#262626]",
        )}
      >
        <div className="items-start relative mx-auto flex max-w-[1600px] items-center justify-center p-6 transition-all duration-300 sm:p-12">
          {/* left — menu */}
          <div className="pointer-events-auto absolute left-6 top-6 z-10 flex items-start gap-4 sm:left-12 sm:top-12">
            <button
              onClick={() => togglePanel("menu")}
              className={cn("flex gap-2.5 text-sm transition-opacity duration-300", menuOpen && "opacity-0")}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <HamburgerIcon />
              <span className="hidden sm:inline">Menu</span>
            </button>
            {/* phones: history sits next to the menu */}
            <IconBtn kind="history" label="My Journey" active={panel === "history"} className="md:hidden" onClick={() => togglePanel("history")}>
              <HistoryIcon />
            </IconBtn>
            <IconBtn kind="search" label="Search" active={searchOpen} className="md:hidden" onClick={() => togglePanel("search")}>
              <SearchIcon />
            </IconBtn>
          </div>

          {/* center — logo (scales a little on scroll). It is the only item in
              the flow, so justify-center puts it at the true centre; Menu and
              the icons are pinned to the edges instead. */}
          <Link href="/" className="pointer-events-auto flex flex-col ">
            <Logo
              className={cn(
                "transition-all duration-500",
                compact ? "h-20 w-[500px]" : "h-22 w-[500px]",
              )}
            />
          </Link>

          {/* right — icons */}
          <div className="pointer-events-auto absolute right-6 top-6 z-10 flex items-start gap-4 sm:right-12 sm:top-12 sm:gap-5">
            <IconBtn kind="search" label="Search" active={searchOpen} className="hidden md:flex" onClick={() => togglePanel("search")}>
              <SearchIcon />
            </IconBtn>
            <IconBtn kind="history" label="My Journey" active={panel === "history"} className="hidden md:flex" onClick={() => togglePanel("history")}>
              <HistoryIcon />
            </IconBtn>
            <IconBtn kind="wishlist" label="My Wishlist" active={panel === "wishlist"} onClick={() => togglePanel("wishlist")}>
              <span ref={heartRef} data-wishlist-target className="relative block">
                <HeartIcon />
                {hasWish && <Dot />}
              </span>
            </IconBtn>
            <IconBtn
              kind="account"
              label={signedIn ? "My account" : "Log in"}
              active={panel === "account"}
              onClick={() => {
                if (!signedIn) return togglePanel("account");
                closePanel();
                router.push("/account");
              }}
            >
              <UserIcon />
            </IconBtn>
            <IconBtn
              kind="cart"
              label="My Selection"
              active={panel === "cart"}
              onClick={() => togglePanel("cart")}
              onPointerEnter={(e) => e.pointerType === "mouse" && setCartHover(true)}
              onPointerLeave={() => setCartHover(false)}
            >
              <span className="relative block">
                <BagIcon />
                {hasCart && <Dot />}
              </span>
            </IconBtn>
          </div>
        </div>
      </header>

      {/* spacer so inner-page content clears the fixed header */}
      {!isHome && <div aria-hidden className="h-16" />}

      <MenuPanel open={menuOpen} onClose={closeMenu} />
      <HeaderPanels />
      <LoginDrawer />
      <SearchPanel />
      <CartPreview hover={cartHover} />
    </>
  );
}

/** Header icon button with the soft hover circle; it stays lit while its panel is open. */
function IconBtn({
  kind,
  label,
  active,
  className,
  children,
  ...rest
}: {
  kind: "history" | "wishlist" | "cart" | "account" | "search";
  label: string;
  active: boolean;
  className?: string;
  children: ReactNode;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <button
      type="button"
      data-panel-trigger={kind}
      aria-label={`${active ? "Close" : "Open"} ${label}`}
      aria-expanded={active}
      className={cn(
        "relative flex items-center justify-center before:absolute before:size-[2em] before:rounded-full before:bg-white/10 before:opacity-0 before:transition-opacity hover:before:opacity-100",
        active && "before:opacity-100",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** White dot on an icon that holds items; pops in with a slight overshoot. */
function Dot() {
  return (
    <span
      aria-hidden
      className="absolute left-full top-0 -ml-1 -mt-0.5 size-[5px] rounded-full bg-white [animation:dot-in_400ms_cubic-bezier(0.17,0.89,0.32,1.27)_both]"
    />
  );
}

/* ---------- side menu panel ----------
   Backdrop fades in; the white card grows out of the round close button
   (clip-path circle → full rounded rect); the links rise + fade in, staggered. */

const EASE_OUT = "cubic-bezier(0.22,1,0.36,1)";
const EASE_FADE = "cubic-bezier(0.17,0.17,0.25,1)";
const CLIP_CLOSED = "inset(4px calc(100% - 52px) calc(100% - 52px) 4px round 24px)";
const CLIP_OPEN = "inset(0px round 8px)";

const secondaryLinks = [
  { href: "/cart", label: "Your bag" },
  { href: "/wishlist", label: "Your wishlist" },
  { href: "/contact", label: "Contact us" },
];

const legalLinks = [
  { href: "#", label: "Privacy Policy" },
  { href: "#", label: "Terms and Conditions" },
  { href: "#", label: "Cookies Policy" },
];

function MenuPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  // Esc to close, lock page scroll, move focus into the menu
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prev;
    };
  }, [open, onClose]);

  // Every animated row: staggered rise + fade when opening; when closing it holds
  // its state until the card has gone, then resets for the next open.
  let row = 0;
  const rise = () => {
    const i = row++;
    return {
      opacity: open ? 1 : 0,
      transform: open ? "translateY(0)" : "translateY(40px)",
      transition: open
        ? `opacity 600ms ${EASE_OUT} ${i * 50}ms, transform 600ms ${EASE_OUT} ${i * 50}ms`
        : "opacity 0s linear 300ms, transform 0s linear 300ms",
    };
  };

  return (
    <>
      {/* backdrop */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-[70] bg-black/40 backdrop-blur-3xl",
          !open && "pointer-events-none",
        )}
        style={{ opacity: open ? 1 : 0, transition: `opacity 300ms ${EASE_FADE}` }}
      />

      {/* card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "fixed inset-2 z-[80] text-foreground md:inset-6 md:right-auto md:w-[564px]",
          !open && "pointer-events-none",
        )}
        style={{ visibility: open ? "visible" : "hidden", transition: open ? "none" : "visibility 0s 300ms" }}
      >
        {/* white surface — grows out of the close button */}
        <div
          className="absolute inset-0 bg-white"
          style={{
            clipPath: open ? CLIP_OPEN : CLIP_CLOSED,
            opacity: open ? 1 : 0,
            transition: open
              ? `clip-path 500ms ${EASE_OUT}, opacity 0s`
              : `clip-path 200ms ${EASE_OUT}, opacity 200ms linear`,
          }}
        />

        {/* content */}
        <div
          className="relative flex h-full flex-col overflow-y-auto px-8 pb-10 pt-24 md:px-14 md:pb-12"
          style={{ opacity: open ? 1 : 0, transition: open ? "none" : "opacity 100ms linear" }}
        >
          <div className="flex flex-1 flex-col justify-center gap-12 md:justify-start">
            <ul className="group/list pointer-events-none -my-3 flex flex-col items-start">
              {links.map((l) => (
                <li key={l.label} style={rise()}>
                  <Link
                    href={l.href}
                    onClick={onClose}
                    className="pointer-events-auto block py-3 font-serif text-[32px] leading-[38px] transition-opacity duration-300 group-hover/list:opacity-30 hover:opacity-100! md:text-[40px] md:leading-[45px]"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>

            <ul className="flex flex-col items-start gap-4 text-base">
              {secondaryLinks.map((l) => (
                <li key={l.label} style={rise()}>
                  <Link href={l.href} onClick={onClose} className="group/link inline-flex items-center gap-2">
                    <Underline>{l.label}</Underline>
                  </Link>
                </li>
              ))}
            </ul>

            <div style={rise()}>
              <Link href="/products" onClick={onClose} className="inline-flex items-center gap-2 font-serif text-base">
                <Underline>Browse the full collection</Underline>
                <ArrowIcon />
              </Link>
            </div>
          </div>

          <ul
            className="mt-12 flex flex-wrap items-center gap-x-10 gap-y-2 text-xs text-muted"
            style={rise()}
          >
            {legalLinks.map((l) => (
              <li key={l.label}>
                <Link href={l.href} onClick={onClose}>
                  <Underline>{l.label}</Underline>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* round close button — the point the card grows from */}
        <button
          ref={closeRef}
          onClick={onClose}
          aria-label="Close menu"
          className="absolute left-1 top-1 grid size-12 place-items-center rounded-full bg-[#ececec] text-foreground transition-colors hover:bg-[#e0e0e0]"
          style={{ opacity: open ? 1 : 0, transition: open ? `opacity 300ms ${EASE_FADE}` : "opacity 100ms linear" }}
        >
          <CloseIcon />
        </button>
      </div>
    </>
  );
}

/** Text with a 1px underline that draws in from the left on hover. */
function Underline({ children }: { children: ReactNode }) {
  return (
    <span className="relative after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:after:origin-left hover:after:scale-x-100">
      {children}
    </span>
  );
}

/* ---------- icons (inline so no icon library needed) ---------- */

function HamburgerIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <line x1="3" y1="7" x2="21" y2="7" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="17" x2="21" y2="17" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="6" y1="18" x2="18" y2="6" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 4v4h4" />
      <path d="M12 8v4l3 2" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 20s-7-4.5-9.5-9A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9.5 5c-2.5 4.5-9.5 9-9.5 9Z" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c.8-3.6 3.9-5.8 7.5-5.8s6.7 2.2 7.5 5.8Z" strokeLinejoin="round" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 7h12l-1 13H7L6 7Z" />
      <path d="M9 7a3 3 0 0 1 6 0" />
    </svg>
  );
}
