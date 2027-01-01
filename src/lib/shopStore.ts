import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Wishlist, cart ("My Selection") and browsing history ("My Journey"), kept in
 * localStorage so they survive reloads, plus which header panel is open.
 *
 * Behaviour follows the reference boutique:
 *  - only one header panel is open at a time (menu / history / wishlist /
 *    cart); pressing the same button again closes it
 *  - the header heart and bag show a small white dot while they hold items
 *  - adding a piece to the cart takes it off the wishlist
 *  - history is grouped into sessions; each session lists what you asked and
 *    the pieces you opened, newest first, and can be deleted (or all of it)
 */
export type ShopItem = {
  id: string;
  name: string;
  image: string;
  /** CSS object-position for the thumbnail */
  pos?: string;
  price?: number;
  href?: string;
};
export type WishItem = ShopItem & { addedAt: number };
export type CartLine = ShopItem & { key: string; size?: string; qty: number };
export type HistoryEntry =
  | { id: string; at: number; kind: "prompt"; text: string }
  | { id: string; at: number; kind: "product"; text: string; item: ShopItem };
export type Session = { id: string; startedAt: number; entries: HistoryEntry[] };
export type Panel = "menu" | "history" | "wishlist" | "cart" | "account" | "search" | null;

/** a quiet gap this long starts a new history session */
const SESSION_GAP = 30 * 60 * 1000;

const uid = () => Math.random().toString(36).slice(2, 10);
const lineKey = (id: string, size?: string) => `${id}::${size ?? ""}`;

type ShopState = {
  panel: Panel;
  /** saved data has been read from localStorage */
  hydrated: boolean;
  wishlist: WishItem[];
  cart: CartLine[];
  sessions: Session[];
  /** set when the user pressed "New session": the next entry opens one */
  freshSession: boolean;
  /** bumps on every add-to-cart, so the header can flash the bag preview */
  cartPulse: number;

  openPanel: (p: Exclude<Panel, null>) => void;
  togglePanel: (p: Exclude<Panel, null>) => void;
  closePanel: (p?: Panel) => void;

  isWished: (id: string) => boolean;
  toggleWish: (item: ShopItem) => boolean;
  removeWish: (id: string) => void;

  addToCart: (item: ShopItem, size?: string) => void;
  setQty: (key: string, qty: number) => void;
  removeLine: (key: string) => void;
  /** puts a removed line back where it was (the cart's CANCEL) */
  restoreLine: (line: CartLine, index: number) => void;
  /** empties the bag (after an order is placed) */
  clearCart: () => void;

  logPrompt: (text: string) => void;
  logProduct: (item: ShopItem) => void;
  removeSession: (id: string) => void;
  clearHistory: () => void;
  newSession: () => void;
};

export const useShop = create<ShopState>()(
  persist(
    (set, get) => {
      /** add an entry to the current session, or start one */
      const log = (entry: HistoryEntry) =>
        set((s) => {
          const [head, ...rest] = s.sessions;
          const last = head?.entries[0];
          const stale = !head || s.freshSession || !last || entry.at - last.at > SESSION_GAP;
          if (stale) {
            return { freshSession: false, sessions: [{ id: uid(), startedAt: entry.at, entries: [entry] }, ...s.sessions] };
          }
          // opening the same piece twice in a row is one visit
          if (entry.kind === "product" && last.kind === "product" && last.item.id === entry.item.id) return s;
          return { sessions: [{ ...head, entries: [entry, ...head.entries] }, ...rest] };
        });

      return {
        panel: null,
        hydrated: false,
        wishlist: [],
        cart: [],
        sessions: [],
        freshSession: false,
        cartPulse: 0,

        openPanel: (p) => set({ panel: p }),
        togglePanel: (p) => set((s) => ({ panel: s.panel === p ? null : p })),
        closePanel: (p) => set((s) => (p === undefined || s.panel === p ? { panel: null } : s)),

        isWished: (id) => get().wishlist.some((w) => w.id === id),
        toggleWish: (item) => {
          const had = get().isWished(item.id);
          set((s) => ({
            wishlist: had
              ? s.wishlist.filter((w) => w.id !== item.id)
              : [{ ...item, addedAt: Date.now() }, ...s.wishlist],
          }));
          return !had;
        },
        removeWish: (id) => set((s) => ({ wishlist: s.wishlist.filter((w) => w.id !== id) })),

        addToCart: (item, size) =>
          set((s) => {
            const key = lineKey(item.id, size);
            const found = s.cart.find((l) => l.key === key);
            const cart = found
              ? s.cart.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l))
              : [{ ...item, key, size, qty: 1 }, ...s.cart];
            return {
              cart,
              wishlist: s.wishlist.filter((w) => w.id !== item.id),
              cartPulse: s.cartPulse + 1,
            };
          }),
        setQty: (key, qty) =>
          set((s) => ({
            cart: qty < 1 ? s.cart.filter((l) => l.key !== key) : s.cart.map((l) => (l.key === key ? { ...l, qty } : l)),
          })),
        removeLine: (key) => set((s) => ({ cart: s.cart.filter((l) => l.key !== key) })),
        restoreLine: (line, index) =>
          set((s) => {
            if (s.cart.some((l) => l.key === line.key)) return s;
            const cart = [...s.cart];
            cart.splice(Math.min(index, cart.length), 0, line);
            return { cart };
          }),
        clearCart: () => set({ cart: [] }),

        logPrompt: (text) => log({ id: uid(), at: Date.now(), kind: "prompt", text }),
        logProduct: (item) => log({ id: uid(), at: Date.now(), kind: "product", text: item.name, item }),
        removeSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),
        clearHistory: () => set({ sessions: [] }),
        newSession: () => set({ freshSession: true }),
      };
    },
    {
      name: "maison:shop:1",
      storage: createJSONStorage(() => localStorage),
      // the open panel and the add-to-cart pulse are per visit
      partialize: (s) => ({ wishlist: s.wishlist, cart: s.cart, sessions: s.sessions, freshSession: s.freshSession }),
      // read storage after hydration (see useShopHydrated) so the server HTML
      // and the first client render agree
      skipHydration: true,
      onRehydrateStorage: () => () => useShop.setState({ hydrated: true }),
    },
  ),
);

/** Number of pieces in the cart (quantities summed). */
export const cartCount = (cart: CartLine[]) => cart.reduce((n, l) => n + l.qty, 0);
export const cartSubtotal = (cart: CartLine[]) => cart.reduce((n, l) => n + (l.price ?? 0) * l.qty, 0);

/** Title of a history session: its first question, else what was looked at. */
export function sessionTitle(s: Session) {
  const first = [...s.entries].reverse();
  const prompt = first.find((e) => e.kind === "prompt");
  return prompt?.text ?? "Visual inspiration";
}
