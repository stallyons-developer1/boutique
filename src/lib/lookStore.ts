import { create } from "zustand";

/**
 * Shared state between the full-bleed "look" section and the fixed bottom
 * prompt bar. While the look section is on screen the prompt bar turns into
 * the look card (thumbnails + wishlist + actions); ✕ or scrolling away turns
 * it back into the prompt bar.
 */
export type LookItem = { src: string; name: string; href: string; pos?: string };
export type Look = { id: string; image: string; imagePos?: string; alt: string; items: LookItem[] };

export const LOOKS: Look[] = [
  {
    id: "hooded-knit",
    image: "/editorial/3.webp",
    imagePos: "50% 22%",
    alt: "Model in a sequinned knit hood and cardigan",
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
    items: [
      { src: "/editorial/4.webp", name: "Sequinned cashmere beanie", href: "/products", pos: "object-top" },
      { src: "/editorial/1.webp", name: "Sequinned double-breasted suit", href: "/products", pos: "object-top" },
      { src: "/hero/04.jpeg", name: "Chunky knit cardigan", href: "/products", pos: "object-top" },
      { src: "/editorial/5.webp", name: "Metallic slingback heel", href: "/products", pos: "object-center" },
    ],
  },
];

type LookState = {
  /** the look section is on screen */
  inView: boolean;
  /** the user closed the card with ✕ (reset when the section is left) */
  dismissed: boolean;
  index: number;
  setInView: (v: boolean) => void;
  dismiss: () => void;
  next: () => void;
};

export const useLookStore = create<LookState>((set) => ({
  inView: false,
  dismissed: false,
  index: 0,
  setInView: (v) => set((s) => (v ? { inView: true } : { inView: false, dismissed: false, index: s.index })),
  dismiss: () => set({ dismissed: true }),
  next: () => set((s) => ({ index: (s.index + 1) % LOOKS.length })),
}));
