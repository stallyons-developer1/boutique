"use client";

import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, formatPrice } from "@/lib/utils";
import { useShop } from "@/lib/shopStore";
import { catalog, type CatalogProduct } from "@/lib/catalog";
import {
  addRecentSearch,
  clearRecentSearches,
  highlight,
  searchCatalog,
  searchHref,
  suggestTerms,
  useRecentSearches,
} from "@/lib/search";

/**
 * Header search, modelled on the reference boutique.
 *
 * Phones: a full-screen white page (✕ top-right, the field under it, then
 * Ideas, two columns of categories and a 3-up grid of suggestions). From md up
 * it drops under the header instead (the header turns white while it is open)
 * over a black/50 overlay: the field centred, link columns on the left, a thin
 * rule, suggestion thumbnails on the right.
 *
 * Typing swaps the links for live results: search-term suggestions with the
 * typed part in bold, and the first matching pieces with a "View all" link to
 * /search. Enter (or a suggestion) opens the results page. Recent searches are
 * kept on this device.
 *
 * The reference opens instantly; here the panel fades in with a short rise and
 * its sections follow one after another, which reads better on a phone.
 */

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const IDEAS = [
  { label: "New arrivals", href: "/products" },
  { label: "Shop the look", href: "/" },
  { label: "The coat edit", href: searchHref("coat") },
  { label: "Gift ideas", href: searchHref("accessories") },
  { label: "Your wishlist", href: "/wishlist" },
];
const CLOTHING = ["Dresses", "Knitwear", "Blazers", "Coats", "Trousers"];
const MORE = ["Skirts", "Tops", "Bags", "Accessories"];

// suggestions while nothing is typed: new pieces first
const SUGGESTED: CatalogProduct[] = [
  ...catalog.filter((p) => p.tag === "New"),
  ...catalog.filter((p) => p.tag !== "New"),
].slice(0, 8);

export default function SearchPanel() {
  const open = useShop((s) => s.panel === "search");
  const closePanel = useShop((s) => s.closePanel);

  // stay mounted through the leave animation
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!mounted || !panel) return;
    const overlay = overlayRef.current;
    const desktop = window.matchMedia("(min-width: 768px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = (ms: number) => (reduce ? 1 : ms);

    if (open) {
      // desktop: sit right under the header
      if (desktop) {
        const head = document.querySelector("header")?.firstElementChild?.getBoundingClientRect();
        panel.style.setProperty("--search-top", `${Math.round(head?.bottom ?? 0)}px`);
      }
      overlay?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: d(200), easing: "ease-out", fill: "both" });
      panel.animate(
        [
          { opacity: 0, transform: `translateY(${desktop ? -10 : 14}px)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: d(desktop ? 260 : 340), easing: EASE, fill: "both" },
      );
      panel.querySelectorAll<HTMLElement>("[data-rise]").forEach((el, i) =>
        el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], {
          duration: d(420),
          delay: d(60 + i * 45),
          easing: EASE,
          fill: "both",
        }),
      );
      inputRef.current?.focus({ preventScroll: true });
    } else {
      overlay?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-in", fill: "both" });
      const out = panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-in", fill: "both" });
      out.onfinish = () => setMounted(false);
    }
  }, [open, mounted]);

  // lock the page behind (keeping the scrollbar's width) + Esc
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    const prev = { overflow: root.style.overflow, pad: document.body.style.paddingRight };
    root.style.overflow = "hidden";
    if (gap) document.body.style.paddingRight = `${gap}px`;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePanel("search");
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev.overflow;
      document.body.style.paddingRight = prev.pad;
      window.removeEventListener("keydown", onKey);
    };
  }, [mounted, closePanel]);

  if (!mounted) return null;
  return createPortal(
    <>
      <div
        ref={overlayRef}
        aria-hidden
        className="fixed inset-0 z-40 hidden bg-black/50 md:block"
        onClick={() => closePanel("search")}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="fixed inset-0 z-[70] overflow-y-auto overscroll-contain bg-white px-6 pb-[calc(40px+env(safe-area-inset-bottom))] font-light text-[#1a202c] md:bottom-auto md:top-(--search-top) md:z-40 md:max-h-[calc(100dvh-var(--search-top))] md:px-8 md:pb-10 lg:px-16"
      >
        <SearchBody inputRef={inputRef} onClose={() => closePanel("search")} />
      </div>
    </>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */

function SearchBody({
  inputRef,
  onClose,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const q = useDeferredValue(value).trim();
  const results = useMemo(() => searchCatalog(q), [q]);
  const terms = useMemo(() => suggestTerms(q), [q]);
  const recent = useRecentSearches();

  const go = (term: string) => {
    const t = term.trim();
    if (!t) return;
    addRecentSearch(t);
    onClose();
    router.push(searchHref(t));
  };
  const pickProduct = () => {
    if (q) addRecentSearch(q);
    onClose();
  };

  return (
    <div className="mx-auto max-w-[1312px]">
      {/* phones: ✕ top-right (the header is covered) */}
      <div className="-mr-3.5 flex h-12 items-center justify-end md:hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close search"
          className="grid size-12 place-items-center text-[#262626]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </div>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(value);
        }}
        className="relative pb-1 md:mx-auto md:mb-6 md:w-[400px]"
      >
        <span className="pointer-events-none absolute left-0 top-0 flex h-[43px] w-10 items-center pl-3 text-[#262626] md:h-[47px]">
          <SearchIcon size={22} />
        </span>
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Search by keyword or product code"
          placeholder="What are you looking for?"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="mb-6 h-[43px] w-full appearance-none rounded-none border-b border-[#e5e5e5]! bg-white pb-2 pl-10 pr-10 pt-[14px] text-[16px] font-light leading-5 tracking-[0.9px] text-[#262626] outline-none transition-colors duration-200 placeholder:text-[#8a8a8a] focus:border-[#262626]! md:h-[47px] md:text-[18px] md:leading-6 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setValue("");
              inputRef.current?.focus();
            }}
            className="absolute right-0 top-0 grid h-[43px] w-10 place-items-center text-[#6f6f6f] transition-colors hover:text-[#262626] md:h-[47px]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </form>

      {q ? (
        <Typed q={q} terms={terms} results={results} onTerm={go} onProduct={pickProduct} onLink={onClose} />
      ) : (
        <Idle recent={recent} onTerm={go} onProduct={pickProduct} onLink={onClose} />
      )}
    </div>
  );
}

/* ---------- nothing typed: ideas, categories, suggestions ---------- */

function Idle({
  recent,
  onTerm,
  onProduct,
  onLink,
}: {
  recent: string[];
  onTerm: (t: string) => void;
  onProduct: () => void;
  onLink: () => void;
}) {
  return (
    <>
      {recent.length > 0 && (
        <div data-rise className="mb-8 md:-mt-2 md:mb-10 md:flex md:items-center md:justify-center md:gap-4">
          <div className="mb-3 flex items-center justify-between md:mb-0">
            <Heading mb="mb-0" small>
              Recent
            </Heading>
            <button
              type="button"
              onClick={clearRecentSearches}
              className="text-[12px] tracking-[0.5px] text-[#6f6f6f] underline underline-offset-4 md:hidden"
            >
              Clear
            </button>
          </div>
          <div className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
            {recent.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onTerm(t)}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#e5e5e5]! px-3.5 py-1.5 text-[13px] leading-4 tracking-[0.4px] text-[#262626] transition-colors hover:border-[#262626]!"
              >
                <ClockIcon />
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-10 md:grid md:grid-cols-[minmax(0,1.5fr)_1px_minmax(0,1fr)]">
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
          <div data-rise className="col-span-2 md:col-span-1">
            <Heading>Ideas</Heading>
            <LinkList items={IDEAS} onLink={onLink} dark />
          </div>
          <div data-rise>
            <Heading>Clothing</Heading>
            <LinkList items={CLOTHING.map((c) => ({ label: c, href: searchHref(c) }))} onLink={onLink} />
          </div>
          <div data-rise>
            <Heading>More</Heading>
            <LinkList items={MORE.map((c) => ({ label: c, href: searchHref(c) }))} onLink={onLink} />
          </div>
        </div>

        <span aria-hidden className="hidden bg-[#e5e5e5] opacity-60 md:block" />

        <div data-rise>
          <Heading mb="mb-8">Our suggestions</Heading>
          <div className="grid grid-cols-3 gap-6 md:grid-cols-3 md:gap-x-8 md:gap-y-8 xl:grid-cols-4 xl:gap-x-10">
            {SUGGESTED.map((p, i) => (
              <Thumb key={p.slug} p={p} onPick={onProduct} className={cn(i >= 6 && "hidden xl:block")} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- typing: term suggestions + live results ---------- */

function Typed({
  q,
  terms,
  results,
  onTerm,
  onProduct,
  onLink,
}: {
  q: string;
  terms: string[];
  results: CatalogProduct[];
  onTerm: (t: string) => void;
  onProduct: () => void;
  onLink: () => void;
}) {
  const shown = results.slice(0, 8);
  return (
    <div className="flex flex-col gap-10 md:grid md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1.6fr)]">
      <div className="grid gap-10 md:grid-cols-2 md:gap-4">
        <div>
          <Heading className="hidden md:block">Searches</Heading>
          <ul className="flex flex-col gap-3">
            {terms.map((t) => {
              const [a, b, c] = highlight(t, q);
              return (
                <li key={t}>
                  <button
                    type="button"
                    onClick={() => onTerm(t)}
                    className="group flex w-full items-center justify-between gap-3 text-left text-[15px] leading-5 tracking-[0.7px] text-[#262626] md:text-[14px] md:leading-[17px]"
                  >
                    <span className="truncate">
                      {a}
                      <strong className="font-medium">{b}</strong>
                      {c}
                    </span>
                    <ArrowIcon />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="hidden md:block">
          <Heading>Ideas</Heading>
          <LinkList items={IDEAS} onLink={onLink} dark />
        </div>
      </div>

      <span aria-hidden className="hidden bg-[#e5e5e5] opacity-60 md:block" />

      <div>
        {shown.length > 0 ? (
          <>
            <div className="mb-6 flex items-baseline justify-between gap-4">
              <Heading mb="mb-0">Products</Heading>
              <span className="text-[12px] tracking-[0.5px] text-[#6f6f6f]">
                {results.length} {results.length === 1 ? "result" : "results"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-6">
              {shown.map((p, i) => (
                <Thumb key={p.slug} p={p} onPick={onProduct} withText className={cn(i >= 6 && "hidden md:block")} />
              ))}
            </div>
            <button
              type="button"
              onClick={() => onTerm(q)}
              className="mt-8 flex h-12 w-full items-center justify-center bg-[#262626] px-3 text-[14px] font-light uppercase leading-[14px] tracking-[1px] text-white transition-colors duration-150 hover:bg-[#e5e5e5] hover:text-[#262626] md:mt-6 md:h-auto md:w-auto md:bg-transparent md:px-0 md:text-[12px] md:tracking-[1px] md:text-[#262626] md:underline md:underline-offset-[6px] md:hover:bg-transparent"
            >
              View all {results.length} {results.length === 1 ? "result" : "results"}
            </button>
          </>
        ) : (
          <div>
            <p className="text-[16px] font-normal leading-6 tracking-[0.6px] text-[#262626]">
              No results for &ldquo;{q}&rdquo;
            </p>
            <p className="mt-1 text-[14px] leading-5 tracking-[0.5px] text-[#6f6f6f]">
              Check the spelling or try a broader word, like &ldquo;dress&rdquo; or &ldquo;knit&rdquo;.
            </p>
            <Heading className="mt-10">You may like</Heading>
            <div className="grid grid-cols-3 gap-6 md:grid-cols-4">
              {SUGGESTED.slice(0, 6).map((p) => (
                <Thumb key={p.slug} p={p} onPick={onProduct} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- bits ---------- */

/** Section title (14px / 3px tracking, medium). `mb` and `small` avoid clashing utility classes. */
function Heading({
  children,
  className,
  mb = "mb-6",
  small,
}: {
  children: ReactNode;
  className?: string;
  mb?: string;
  small?: boolean;
}) {
  return (
    <h2
      className={cn(
        "font-medium uppercase tracking-[3px] text-[#1a202c]",
        small ? "text-[12px] leading-[14px]" : "text-[14px] leading-[17px]",
        mb,
        className,
      )}
    >
      {children}
    </h2>
  );
}

function LinkList({
  items,
  onLink,
  dark,
}: {
  items: { label: string; href: string }[];
  onLink: () => void;
  dark?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((l) => (
        <li key={l.label}>
          <Link
            href={l.href}
            onClick={onLink}
            className={cn(
              "text-[14px] font-normal leading-[17px] tracking-[0.8px] transition-colors duration-150 hover:text-[#262626] hover:underline hover:underline-offset-4 md:font-light",
              dark ? "text-[#262626]" : "text-[#6f6f6f]",
            )}
          >
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Thumb({
  p,
  onPick,
  withText,
  className,
}: {
  p: CatalogProduct;
  onPick: () => void;
  withText?: boolean;
  className?: string;
}) {
  return (
    <Link href={`/products/${p.slug}`} onClick={onPick} className={cn("group block min-w-0", className)}>
      <div className="relative aspect-[98/125] overflow-hidden" style={{ backgroundColor: p.color }}>
        <Image
          src={p.image}
          alt={withText ? "" : p.name}
          fill
          sizes="(min-width: 1280px) 140px, (min-width: 768px) 12vw, 45vw"
          className={cn("object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]", p.imagePos)}
          draggable={false}
        />
        {p.tag && withText && (
          <span className="absolute left-2 top-2 rounded-full bg-white/80 px-2 py-0.5 text-[10px] uppercase leading-4 tracking-[1px] text-[#262626] backdrop-blur-sm">
            {p.tag}
          </span>
        )}
      </div>
      {withText && (
        <>
          <p className="mt-2 truncate text-[13px] leading-4 tracking-[0.4px] text-[#262626] md:text-[12px]">{p.name}</p>
          <p className="mt-0.5 text-[12px] leading-4 tracking-[0.4px] text-[#6f6f6f]">{formatPrice(p.price)}</p>
        </>
      )}
    </Link>
  );
}

export function SearchIcon({ size = 21, strokeWidth = 1.5 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L20 20" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      className="shrink-0 text-[#9a9a9a] transition-colors group-hover:text-[#262626]"
      aria-hidden
    >
      <path d="M17 17L7 7M7 15V7h8" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-[#9a9a9a]" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}
