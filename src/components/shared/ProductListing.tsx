"use client";

import { useMemo, useState } from "react";
import ListingCard from "@/components/shared/ListingCard";
import type { Product } from "@/lib/products";
import { listingCategories, sortOptions } from "@/lib/listing";

const STEP = 12; // how many more the "View more" button reveals

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
      <line x1="4" y1="7" x2="20" y2="7" />
      <circle cx="9" cy="7" r="2" fill="var(--color-background)" />
      <line x1="4" y1="17" x2="20" y2="17" />
      <circle cx="15" cy="17" r="2" fill="var(--color-background)" />
    </svg>
  );
}

export default function ProductListing({ items }: { items: Product[] }) {
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState<string>(sortOptions[0]);
  const [shown, setShown] = useState(STEP);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    const base = cat === "All" ? items : items.filter((p) => p.category === cat);
    const r = [...base];
    if (sort === "Price: Low to High") r.sort((a, b) => a.price - b.price);
    else if (sort === "Price: High to Low") r.sort((a, b) => b.price - a.price);
    else if (sort === "Newest")
      r.sort((a, b) => (b.tag === "New" ? 1 : 0) - (a.tag === "New" ? 1 : 0));
    return r;
  }, [items, cat, sort]);

  const visible = filtered.slice(0, shown);
  const remaining = filtered.length - visible.length;
  const nextStep = Math.min(STEP, remaining);

  return (
    <>
      {/* ── FILTERS bar (rule + count + toggle) ──────────────────────── */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <span className="text-xs tracking-wide text-muted">
          1&ndash;{visible.length} of {filtered.length} products
        </span>
        <button
          type="button"
          onClick={() => setFiltersOpen((o) => !o)}
          aria-expanded={filtersOpen}
          className="flex items-center gap-2.5 text-sm font-light uppercase tracking-[0.1em] text-foreground"
        >
          Filters
          <FilterIcon />
        </button>
      </div>

      {/* collapsible filter panel: category + sort */}
      <div
        className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-out ${
          filtersOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0">
          <div className="flex flex-col gap-5 border-b border-border py-5 sm:flex-row sm:items-center sm:justify-between">
            {/* phones: one swipeable row of categories; wraps from sm up */}
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
              {listingCategories.map((c) => {
                const active = c === cat;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCat(c);
                      setShown(STEP);
                    }}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition-colors ${
                      active
                        ? "bg-foreground text-background"
                        : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <span className="text-muted">Sort</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setShown(STEP);
                }}
                className="cursor-pointer rounded-full border border-border bg-transparent px-3 py-1.5 text-sm text-foreground focus:outline-none"
              >
                {sortOptions.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* ── PRODUCT GRID (3 columns) ─────────────────────────────────── */}
      {/* phones: near edge-to-edge 2-up (2px outer, 4px between), 28px rows */}
      <div className="-mx-3.5 mt-6 grid grid-cols-2 gap-x-1 gap-y-7 sm:mx-0 sm:mt-8 sm:gap-x-4 sm:gap-y-10 md:grid-cols-3">
        {visible.map((p) => (
          <ListingCard key={p.slug} product={p} />
        ))}
      </div>

      {/* ── VIEW MORE (load-more) ────────────────────────────────────── */}
      {remaining > 0 && (
        <div className="mt-14 flex justify-center">
          <button
            type="button"
            onClick={() => setShown((s) => s + STEP)}
            className="border border-foreground px-10 py-3.5 text-sm font-light uppercase tracking-[0.12em] text-foreground transition-colors hover:bg-foreground hover:text-background"
          >
            View {nextStep} more
          </button>
        </div>
      )}
    </>
  );
}
