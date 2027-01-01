import { useSyncExternalStore } from "react";
import { catalog, type CatalogProduct } from "./catalog";

/**
 * Search over the (local) catalogue: product name, category, everyday words
 * for a category ("jacket", "sweater", "bag"…), colourways, SKU and the
 * description. Every word of the query has to match something; a match at the
 * start of a word in the name counts most. Runs in the browser — the catalogue
 * is small — and will move to the API with the rest of the data later.
 */

// everyday words → our categories
const SYNONYMS: Record<string, string[]> = {
  coat: ["Coats", "Outerwear"],
  jacket: ["Blazers", "Coats", "Outerwear"],
  outerwear: ["Coats", "Outerwear", "Blazers"],
  blazer: ["Blazers"],
  tailoring: ["Blazers", "Trousers"],
  dress: ["Dresses"],
  gown: ["Dresses"],
  knit: ["Knitwear"],
  sweater: ["Knitwear"],
  jumper: ["Knitwear"],
  cardigan: ["Knitwear"],
  cashmere: ["Knitwear"],
  pant: ["Trousers"],
  trouser: ["Trousers"],
  skirt: ["Skirts"],
  top: ["Tops"],
  shirt: ["Tops"],
  blouse: ["Tops"],
  bag: ["Bags"],
  tote: ["Bags"],
  scarf: ["Accessories"],
  accessor: ["Accessories", "Bags"],
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const words = (s: string) => norm(s).split(" ").filter(Boolean);

type Indexed = { p: CatalogProduct; name: string[]; cat: string; colours: string; rest: string };
const INDEX: Indexed[] = catalog.map((p) => ({
  p,
  name: words(p.name),
  cat: norm(p.category),
  colours: norm(p.colourways.map((c) => c.name).join(" ")),
  rest: norm(`${p.sku} ${p.group} ${p.description}`),
}));

function synonymCats(token: string) {
  const out = new Set<string>();
  if (token.length < 3) return out;
  for (const [key, cats] of Object.entries(SYNONYMS)) {
    if (token.startsWith(key) || key.startsWith(token)) cats.forEach((c) => out.add(norm(c)));
  }
  return out;
}

function scoreToken(it: Indexed, t: string) {
  if (it.name.some((w) => w.startsWith(t))) return 4;
  if (it.cat.startsWith(t) || (t.length > 3 && it.cat.startsWith(t.replace(/s$/, "")))) return 3;
  if (synonymCats(t).has(it.cat)) return 3;
  if (t.length >= 3 && it.name.some((w) => w.includes(t))) return 2.5;
  if (it.colours.split(" ").some((w) => w.startsWith(t))) return 2;
  if (t.length >= 3 && it.rest.includes(t)) return 1;
  return 0;
}

/** Products matching `query`, best first. */
export function searchCatalog(query: string): CatalogProduct[] {
  const tokens = words(query);
  if (!tokens.length) return [];
  const hits: { p: CatalogProduct; s: number; i: number }[] = [];
  INDEX.forEach((it, i) => {
    let s = 0;
    for (const t of tokens) {
      const v = scoreToken(it, t);
      if (!v) return;
      s += v;
    }
    hits.push({ p: it.p, s, i });
  });
  return hits.sort((a, b) => b.s - a.s || a.i - b.i).map((h) => h.p);
}

// words people can be steered to: categories plus every product name
const TERMS = Array.from(
  new Set([...catalog.map((p) => p.category.toLowerCase()), ...catalog.map((p) => p.name.toLowerCase())]),
);

/** Search-term suggestions for what has been typed so far (the query itself first). */
export function suggestTerms(query: string, n = 5): string[] {
  const q = norm(query);
  if (!q) return [];
  const starts = TERMS.filter((t) => norm(t).startsWith(q));
  const inside = TERMS.filter((t) => !norm(t).startsWith(q) && norm(t).includes(q));
  const byLen = (a: string, b: string) => a.length - b.length;
  return Array.from(new Set([query.trim().toLowerCase(), ...starts.sort(byLen), ...inside.sort(byLen)])).slice(0, n);
}

/** Split `text` around the typed part, for bolding it in a suggestion. */
export function highlight(text: string, query: string): [string, string, string] {
  const q = query.trim().toLowerCase();
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return [text, "", ""];
  return [text.slice(0, i), text.slice(i, i + q.length), text.slice(i + q.length)];
}

export const searchHref = (q: string) => `/search?q=${encodeURIComponent(q.trim())}`;

/* ---------- recent searches (this device) ---------- */

const RECENT_KEY = "maison:recent-searches";
const RECENT_EVENT = "maison:recent-searches";
const EMPTY: string[] = [];
let cache: { raw: string | null; list: string[] } = { raw: null, list: EMPTY };

function readRecent(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(RECENT_KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cache.raw) return cache.list;
  let list = EMPTY;
  try {
    const v = raw ? JSON.parse(raw) : [];
    if (Array.isArray(v)) list = v.filter((x): x is string => typeof x === "string").slice(0, 6);
  } catch {
    list = EMPTY;
  }
  cache = { raw, list };
  return list;
}

function writeRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked: recent searches are a nicety */
  }
  window.dispatchEvent(new Event(RECENT_EVENT));
}

export function addRecentSearch(q: string) {
  const term = q.trim();
  if (!term) return;
  writeRecent([term, ...readRecent().filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6));
}

export function clearRecentSearches() {
  writeRecent([]);
}

function subscribe(cb: () => void) {
  window.addEventListener(RECENT_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(RECENT_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** The last few searches made on this device (empty on the server). */
export function useRecentSearches() {
  return useSyncExternalStore(subscribe, readRecent, () => EMPTY);
}
