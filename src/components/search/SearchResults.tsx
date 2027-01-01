"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Container } from "@/components/ui/container";
import ProductListing from "@/components/shared/ProductListing";
import ListingCard from "@/components/shared/ListingCard";
import { SearchIcon } from "@/components/search/SearchPanel";
import { catalog } from "@/lib/catalog";
import { addRecentSearch, searchCatalog, searchHref, suggestTerms } from "@/lib/search";

const POPULAR = ["Dresses", "Knitwear", "Coats", "Blazers", "Trousers", "Bags"];
const FALLBACK = [...catalog.filter((p) => p.tag === "New"), ...catalog.filter((p) => p.tag !== "New")].slice(0, 4);

/**
 * /search?q=… — the query as a serif title with the count, a field to refine
 * it, related searches as a swipeable row of pills, then the usual listing
 * (filters, 2-up on phones / 3-up from md, "View more"). With no match it says
 * so and offers a few pieces instead.
 */
export default function SearchResults() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const results = useMemo(() => searchCatalog(q), [q]);
  const related = useMemo(
    () => (q ? suggestTerms(q, 8).filter((t) => t !== q.toLowerCase()) : POPULAR.map((c) => c.toLowerCase())),
    [q],
  );

  return (
    <main className="min-h-screen bg-background pb-24 pt-6 sm:pt-14">
      <Container>
        <nav aria-label="Breadcrumb" className="text-xs tracking-wide text-muted">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="transition-colors hover:text-foreground">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="text-foreground">Search</li>
          </ol>
        </nav>

        <header className="mx-auto mt-8 flex max-w-xl flex-col items-center text-center sm:mt-10">
          {q ? (
            <>
              <p className="text-[11px] uppercase tracking-[3px] text-muted">Results for</p>
              <h1 className="mt-3 break-words font-serif text-[2rem] leading-tight sm:text-5xl">&ldquo;{q}&rdquo;</h1>
              <p className="mt-3 text-sm tracking-wide text-muted">
                {results.length} {results.length === 1 ? "product" : "products"}
              </p>
            </>
          ) : (
            <h1 className="font-serif text-[2rem] leading-tight sm:text-5xl">Search</h1>
          )}
          {/* keyed so the field refills when the query changes */}
          <RefineField key={q} initial={q} />
        </header>

        {related.length > 0 && (
          <div className="-mx-4 mb-8 mt-6 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {related.map((t) => (
              <Link
                key={t}
                href={searchHref(t)}
                onClick={() => addRecentSearch(t)}
                className="shrink-0 rounded-full border border-border px-4 py-1.5 text-[13px] capitalize tracking-[0.3px] text-foreground/80 transition-colors hover:border-foreground hover:text-foreground"
              >
                {t}
              </Link>
            ))}
          </div>
        )}

        {q && results.length > 0 && <ProductListing key={q} items={results} />}

        {q && results.length === 0 && (
          <section className="mt-6 text-center">
            <p className="text-base text-foreground">We couldn&rsquo;t find anything for &ldquo;{q}&rdquo;.</p>
            <p className="mt-1 text-sm text-muted">Check the spelling, or try a broader word like &ldquo;dress&rdquo; or &ldquo;knit&rdquo;.</p>
            <h2 className="mb-6 mt-14 text-[13px] font-medium uppercase tracking-[3px] text-foreground">You may like</h2>
            <div className="-mx-3.5 grid grid-cols-2 gap-x-1 gap-y-7 text-left sm:mx-0 sm:gap-x-4 md:grid-cols-4">
              {FALLBACK.map((p) => (
                <ListingCard key={p.slug} product={p} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </main>
  );
}

function RefineField({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const t = value.trim();
        if (!t) return;
        addRecentSearch(t);
        router.push(searchHref(t));
      }}
      className="relative mt-8 w-full max-w-[400px]"
    >
      <span className="pointer-events-none absolute left-0 top-0 flex h-[47px] w-10 items-center pl-3 text-[#262626]">
        <SearchIcon size={22} />
      </span>
      <input
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Search by keyword or product code"
        placeholder="What are you looking for?"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-[47px] w-full appearance-none rounded-none border-b border-[#e5e5e5]! bg-transparent pb-2 pl-10 pr-3 pt-[14px] text-[16px] font-light leading-6 tracking-[0.9px] text-[#262626] outline-none transition-colors duration-200 placeholder:text-[#8a8a8a] focus:border-[#262626]! sm:text-[18px] [&::-webkit-search-cancel-button]:hidden"
      />
    </form>
  );
}
