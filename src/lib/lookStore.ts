import { create } from "zustand";
import { getLookProduct, lookShopItem } from "@/lib/lookProducts";
import { useShop } from "@/lib/shopStore";

/**
 * Shared state between the full-bleed "look" section, the product sections
 * that open under it, and the fixed bottom prompt bar.
 *
 *  - While the look section is on screen the prompt bar turns into the look
 *    card (thumbnails + wishlist + actions).
 *  - "Other suggestions" opens the look's lead product: product sections are
 *    added under the look and, while they are on screen, the bar turns into the
 *    product card instead (big, or compact while scrolling down).
 *  - ✕ turns the card back into the prompt bar until the zone changes.
 */
export type LookItem = { src: string; name: string; href: string; pos?: string };
export type Look = {
  id: string;
  image: string;
  imagePos?: string;
  alt: string;
  /** product opened by "Other suggestions" (see lookProducts.ts) */
  lead: string;
  items: LookItem[];
};

export const LOOKS: Look[] = [
  {
    id: "hooded-knit",
    image: "/editorial/3.webp",
    imagePos: "50% 22%",
    alt: "Model in a sequinned knit hood and cardigan",
    lead: "knit-hood",
    items: [
      { src: "/editorial/3.webp", name: "Sequinned knit hood", href: "/products", pos: "object-top" },
      { src: "/editorial/4.webp", name: "Sequinned cashmere beanie", href: "/products", pos: "object-top" },
      { src: "/editorial/1.webp", name: "Sequinned double-breasted suit", href: "/products", pos: "object-top" },
      { src: "/editorial/5.webp", name: "Metallic slingback heel", href: "/products", pos: "object-center" },
      { src: "/hero/04.jpeg", name: "Chunky knit cardigan", href: "/products", pos: "object-top" },
    ],
  },
  {
    id: "shearling",
    image: "/editorial/2.webp",
    imagePos: "50% 25%",
    alt: "Model in a shearling trapper hat",
    lead: "trapper-hat",
    items: [
      { src: "/editorial/2.webp", name: "Shearling trapper hat", href: "/products", pos: "object-top" },
      { src: "/hero/01.jpeg", name: "Textured knit with leather pouch", href: "/products", pos: "object-center" },
      { src: "/editorial/5.webp", name: "Metallic slingback heel", href: "/products", pos: "object-center" },
    ],
  },
  {
    id: "draped-knit",
    image: "/editorial/4.webp",
    imagePos: "50% 20%",
    alt: "Model in a knit beanie and draped wrap",
    lead: "cashmere-beanie",
    items: [
      { src: "/editorial/4.webp", name: "Sequinned cashmere beanie", href: "/products", pos: "object-top" },
      { src: "/editorial/1.webp", name: "Sequinned double-breasted suit", href: "/products", pos: "object-top" },
      { src: "/hero/04.jpeg", name: "Chunky knit cardigan", href: "/products", pos: "object-top" },
      { src: "/editorial/5.webp", name: "Metallic slingback heel", href: "/products", pos: "object-center" },
    ],
  },
];

export type Zone = "look" | "product" | null;

type LookState = {
  /** the look section is on screen */
  lookInView: boolean;
  /** the product sections are on screen */
  productInView: boolean;
  /** the user closed the card with ✕ (reset when the zone changes) */
  dismissed: boolean;
  index: number;
  /** product opened under the look, or null */
  productId: string | null;
  /** bumps on every open so re-opening scrolls to the gallery again */
  openSeq: number;
  /** product card shrunk to its compact bar (while scrolling down) */
  compact: boolean;
  setLookInView: (v: boolean) => void;
  setProductInView: (v: boolean) => void;
  dismiss: () => void;
  openProduct: (id: string) => void;
  closeProduct: () => void;
  setCompact: (v: boolean) => void;
};

type ZoneFields = Pick<LookState, "lookInView" | "productInView" | "productId">;
export const zoneOf = (s: ZoneFields): Zone =>
  s.productId && s.productInView ? "product" : s.lookInView ? "look" : null;

export const useLookStore = create<LookState>((set) => {
  /** apply a change; a new zone clears ✕ */
  const patch = (fn: (s: LookState) => Partial<LookState>) =>
    set((s) => {
      const p = fn(s);
      return zoneOf({ ...s, ...p }) !== zoneOf(s) ? { ...p, dismissed: false } : p;
    });

  return {
    lookInView: false,
    productInView: false,
    dismissed: false,
    index: 0,
    productId: null,
    openSeq: 0,
    compact: false,
    setLookInView: (v) => patch(() => ({ lookInView: v })),
    setProductInView: (v) => patch(() => ({ productInView: v })),
    dismiss: () => set({ dismissed: true }),
    openProduct: (id) => {
      const p = getLookProduct(id);
      if (p) useShop.getState().logProduct(lookShopItem(p)); // → My Journey
      patch((s) => ({ productId: id, openSeq: s.openSeq + 1, compact: false }));
    },
    closeProduct: () => patch(() => ({ productId: null, productInView: false, compact: false })),
    setCompact: (v) => set((s) => (s.compact === v ? s : { compact: v })),
  };
});
