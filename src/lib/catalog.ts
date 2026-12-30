import { listing } from "./listing";
import { products, type Product } from "./products";

/**
 * One catalogue for every product page: the ready-to-wear listing plus the
 * original sample products (a listing style wins when both use the same slug).
 * The product page needs more than a card does — a gallery, colourways,
 * sizes and the copy for the details drawer — so those are derived here from
 * the base data until real product data (Phase 5, MongoDB) replaces them.
 */

export type Colourway = { name: string; hex: string };

export type CatalogProduct = Product & {
  image: string;
  sku: string;
  /** breadcrumb: department / group / category */
  group: string;
  gallery: string[];
  colourways: Colourway[];
  sizes: string[];
  headline: string;
  story: string[];
  materials: string;
  care: string;
  features: string[];
};

const IMAGES = [
  "/editorial/1.webp",
  "/hero/02.jpeg",
  "/editorial/3.webp",
  "/hero/04.jpeg",
  "/editorial/4.webp",
  "/hero/01.jpeg",
  "/editorial/2.webp",
  "/hero/03.jpeg",
  "/editorial/5.webp",
  "/hero/05.jpeg",
];

const PALETTE: Colourway[] = [
  { name: "Oat", hex: "#e6dccb" },
  { name: "Camel", hex: "#b4824f" },
  { name: "Sage", hex: "#9b9c84" },
  { name: "Slate", hex: "#5d6064" },
  { name: "Espresso", hex: "#4b3527" },
  { name: "Blush", hex: "#ecc9c3" },
  { name: "Midnight", hex: "#272c3a" },
  { name: "Chalk", hex: "#f3f0e2" },
];

const ACCESSORY = new Set(["Bags", "Accessories"]);

type Copy = { materials: string; care: string; features: string[] };
const COPY: Record<string, Copy> = {
  Dresses: {
    materials: "Woven from a fluid, softly lustrous yarn that falls close to the body without clinging. Fully lined in silk-cotton voile.",
    care: "Dry clean only. Steam lightly on the reverse; do not tumble dry.",
    features: ["Concealed side zip", "Bias-cut skirt", "Made in Pakistan"],
  },
  Knitwear: {
    materials: "Knitted from long-staple fibres for a light, warm hand that grows softer with every wear.",
    care: "Hand wash cold or dry clean. Dry flat in the shade.",
    features: ["Ribbed cuffs and hem", "Relaxed fit", "Made in Pakistan"],
  },
  Blazers: {
    materials: "Tailored in a fine, breathable cloth with a half canvas that shapes to the wearer over time.",
    care: "Dry clean only. Hang on a shaped hanger between wears.",
    features: ["Horn buttons", "Lined sleeves", "Made in Pakistan"],
  },
  Coats: {
    materials: "Cut from a dense, brushed cloth that keeps its shape while staying light on the shoulders.",
    care: "Dry clean only. Brush gently after wearing.",
    features: ["Deep patch pockets", "Back vent", "Made in Pakistan"],
  },
  Bags: {
    materials: "Vegetable-tanned leather with a soft hand, lined in cotton canvas and finished by hand at the edges.",
    care: "Keep away from heat and moisture. Store in the dust bag provided.",
    features: ["Magnetic closure", "Adjustable, detachable strap", "Inner zip pocket"],
  },
  Accessories: {
    materials: "Pure silk twill with hand-rolled edges.",
    care: "Dry clean only. Iron on low heat on the reverse.",
    features: ["Hand-rolled hem", "Gift box included"],
  },
};
const DEFAULT_COPY: Copy = {
  materials: "Made from natural fibres chosen for their softness, drape and longevity.",
  care: "Dry clean or gentle hand wash. Do not tumble dry.",
  features: ["Natural fibres", "Made in Pakistan"],
};

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function enrich(p: Product, i: number): CatalogProduct {
  const h = hash(p.slug);
  const image = p.image ?? IMAGES[i % IMAGES.length];
  const start = IMAGES.indexOf(image);
  // five gallery frames: the product's own image first, then the next ones
  const gallery = Array.from({ length: 5 }, (_, k) => IMAGES[(Math.max(start, 0) + k * 2) % IMAGES.length]);
  gallery[0] = image;
  const count = p.colours ?? (h % 4 === 0 ? 6 : 1);
  const colourways = Array.from({ length: count }, (_, k) => PALETTE[(h + k) % PALETTE.length]);
  const accessory = ACCESSORY.has(p.category);
  const copy = COPY[p.category] ?? DEFAULT_COPY;
  return {
    ...p,
    image,
    imagePos: p.imagePos ?? "object-top",
    sku: `MSN${(h % 900000 + 100000).toString()}${p.category.slice(0, 2).toUpperCase()}`,
    group: accessory ? "Accessories" : "Ready-to-wear",
    gallery,
    colourways,
    sizes: accessory ? ["One Size"] : ["XS", "S", "M", "L", "XL"],
    headline: `${p.name}, finished by hand`,
    story: [
      p.description,
      "Every piece is designed in our studio and made in small runs by workshops we know by name, so it can be worn, mended and loved for many seasons.",
    ],
    ...copy,
  };
}

const seen = new Set<string>();
export const catalog: CatalogProduct[] = [...listing, ...products]
  .filter((p) => (seen.has(p.slug) ? false : (seen.add(p.slug), true)))
  .map(enrich);

export function getCatalogProduct(slug: string) {
  return catalog.find((p) => p.slug === slug);
}

/** "You may also be interested in": same category first, then neighbours. */
export function similarTo(p: CatalogProduct, n = 10) {
  const same = catalog.filter((q) => q.slug !== p.slug && q.category === p.category);
  const rest = catalog.filter((q) => q.slug !== p.slug && q.category !== p.category && q.group === p.group);
  return [...same, ...rest].slice(0, n);
}

/** "Complete the look": pieces from other categories that pair with it. */
export function completeTheLook(p: CatalogProduct, n = 8) {
  const others = catalog.filter((q) => q.category !== p.category);
  const h = hash(p.slug);
  return Array.from({ length: Math.min(n, others.length) }, (_, k) => others[(h + k * 3) % others.length]).filter(
    (q, k, a) => a.indexOf(q) === k,
  );
}

export const PACKAGING_COPY = {
  title: "Packaging",
  lead: "Each piece leaves our studio wrapped with the same care that went into making it.",
  body: [
    "Orders arrive in our signature box, tied with a cotton ribbon and lined with tissue paper. Bags and accessories travel in their own dust bag.",
    "Our boxes and tissue are made from recycled and responsibly sourced paper, and can be recycled again at home.",
    "Sending a gift? Add a handwritten note at checkout and we will leave the price out of the parcel.",
  ],
};

export const SHIPPING_COPY = {
  title: "Shipping and returns",
  sections: [
    {
      heading: "Shipping",
      body: [
        "Standard delivery within 3–5 working days across Pakistan, free on orders over Rs 10,000.",
        "Express delivery within 1–2 working days in Lahore, Karachi and Islamabad.",
      ],
    },
    {
      heading: "Returns",
      body: [
        "You can return any unworn piece within 14 days of delivery. Book a free collection from your account or contact our client service.",
        "Refunds are issued to the original payment method within 7 working days of the return reaching us.",
      ],
    },
  ],
};
