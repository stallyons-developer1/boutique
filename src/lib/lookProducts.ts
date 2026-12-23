/**
 * Products that can be opened from the look card ("Other suggestions").
 * Each one feeds the product sections under the look: a horizontal photo
 * gallery, a description box and an "other suggestions" row.
 *
 * Dummy data until products come from the database. Photos are the site's own
 * editorial shots; `zoom` + `origin` crop into a shot for close-up details.
 */
export type Shot = { src: string; zoom?: number; origin?: string; pos?: string };

export type LookProduct = {
  id: string;
  name: string;
  price: number;
  colour: string;
  sku: string;
  /** photos for the horizontal gallery, lead shot first */
  gallery: Shot[];
  description: string;
  details: string[];
  materials: string[];
  howToStyle: string;
};

const E1 = "/editorial/1.webp"; // sequinned suit, full length
const E2 = "/editorial/2.webp"; // shearling trapper hat
const E3 = "/editorial/3.webp"; // knit hood + cardigan
const E4 = "/editorial/4.webp"; // knit beanie + draped wrap
const E5 = "/editorial/5.webp"; // slingback heel
const H1 = "/hero/01.jpeg"; // knit with leather pouch
const H4 = "/hero/04.jpeg"; // chunky knit cardigan + felt hat

export const LOOK_PRODUCTS: LookProduct[] = [
  {
    id: "knit-hood",
    name: "Sequinned knit hood cardigan",
    price: 38500,
    colour: "Smoke (K2104)",
    sku: "MS-K2104-SMK",
    gallery: [
      { src: E3 },
      { src: E3, zoom: 1.9, origin: "52% 22%" },
      { src: E3, zoom: 1.7, origin: "35% 78%" },
      { src: E4 },
      { src: H4, pos: "50% 30%" },
      { src: E5 },
    ],
    description:
      "A hooded cardigan knitted from a soft wool and mohair blend, scattered with tiny paillettes that catch the light with every movement. The hood falls softly around the face, and the relaxed body closes with tonal horn buttons.",
    details: ["Attached knitted hood", "Tonal horn buttons", "Relaxed fit, hip length", "Hand-applied paillettes", "Made in Italy"],
    materials: [
      "62% Wool, 28% Mohair, 10% Polyamide",
      "The yarn is spun for a light, airy hand, then embroidered by hand so each paillette sits flat against the knit.",
    ],
    howToStyle:
      "Wear it over a fine knit and fluid trousers in the same smoky tones, with the hood up for an evening look and down for daytime.",
  },
  {
    id: "cashmere-beanie",
    name: "Sequinned cashmere beanie",
    price: 12900,
    colour: "Graphite (C0871)",
    sku: "MS-C0871-GRA",
    gallery: [
      { src: E4 },
      { src: E4, zoom: 1.9, origin: "50% 14%" },
      { src: E4, zoom: 1.6, origin: "60% 70%" },
      { src: E3 },
      { src: H4, pos: "50% 25%" },
      { src: E1 },
    ],
    description:
      "A close-fitting beanie in pure cashmere, worked in an open stitch and lit with a scattering of sequins. Soft enough to wear all day, light enough to fold into a pocket.",
    details: ["Open-stitch knit", "Hand-applied sequins", "One size", "Made in Italy"],
    materials: ["100% Cashmere", "Combed cashmere is knitted on fine gauges for warmth without weight."],
    howToStyle: "Pair it with the matching draped wrap, or let it lift a plain coat with a little shine.",
  },
  {
    id: "sequin-suit",
    name: "Sequinned double-breasted suit",
    price: 89000,
    colour: "Pewter (S5530)",
    sku: "MS-S5530-PEW",
    gallery: [
      { src: E1 },
      { src: E1, zoom: 2, origin: "50% 22%" },
      { src: E1, zoom: 1.8, origin: "50% 70%" },
      { src: E5 },
      { src: E3 },
      { src: E4 },
    ],
    description:
      "A double-breasted jacket and wide-leg trousers covered in tonal sequins, cut with sharp shoulders and a softly draped leg. Tailoring made for the evening.",
    details: ["Peak lapels", "Double-breasted closure", "Wide-leg trousers with pressed crease", "Fully lined", "Made in Italy"],
    materials: ["Shell: 100% Polyester sequins on a viscose base", "Lining: 100% Cupro"],
    howToStyle: "Keep it tonal: a fine knit under the jacket and a pointed slingback for a long, clean line.",
  },
  {
    id: "slingback",
    name: "Metallic slingback heel",
    price: 24500,
    colour: "Black (L1009)",
    sku: "MS-L1009-BLK",
    gallery: [
      { src: E5 },
      { src: E5, zoom: 2, origin: "60% 45%" },
      { src: E5, zoom: 1.8, origin: "45% 52%" },
      { src: E1 },
      { src: E3 },
      { src: E4 },
    ],
    description:
      "A pointed slingback on a slim heel, in supple leather with a fine metallic edge along the topline. The adjustable strap holds the foot neatly.",
    details: ["Pointed toe", "75 mm heel", "Adjustable slingback strap", "Leather sole", "Made in Italy"],
    materials: ["Upper: 100% Calf leather", "Lining and sole: 100% Leather"],
    howToStyle: "The finishing touch for tailoring and knitwear alike — let it peek out from under a wide trouser.",
  },
  {
    id: "knit-cardigan",
    name: "Chunky knit cardigan",
    price: 34000,
    colour: "Oatmeal (K3310)",
    sku: "MS-K3310-OAT",
    gallery: [
      { src: H4, pos: "50% 30%" },
      { src: H4, zoom: 1.8, origin: "40% 50%" },
      { src: H4, zoom: 1.7, origin: "60% 25%" },
      { src: H1, pos: "50% 40%" },
      { src: E3 },
      { src: E4 },
    ],
    description:
      "A generous cardigan in a chunky honeycomb knit, with a stand collar and a row of small buttons. Built to layer over shirts and fine knits through the colder months.",
    details: ["Honeycomb stitch", "Stand collar", "Button front", "Relaxed fit", "Made in Italy"],
    materials: ["70% Wool, 30% Cashmere", "Knitted on a coarse gauge for a soft, raised texture."],
    howToStyle: "Belt it loosely over a crisp shirt, or wear it open over a silk slip for contrast.",
  },
  {
    id: "trapper-hat",
    name: "Shearling trapper hat",
    price: 46000,
    colour: "Natural (F0420)",
    sku: "MS-F0420-NAT",
    gallery: [
      { src: E2 },
      { src: E2, zoom: 1.8, origin: "50% 25%" },
      { src: E2, zoom: 1.6, origin: "70% 55%" },
      { src: H1, pos: "50% 40%" },
      { src: E4 },
      { src: E5 },
    ],
    description:
      "A trapper hat in long-haired shearling, with full ear flaps that frame the face. Warm, light and soft against the skin.",
    details: ["Long-haired shearling", "Full ear flaps", "Suede lining", "Made in Italy"],
    materials: ["100% Shearling", "Lining: 100% Goat suede"],
    howToStyle: "Let it be the statement: a sequinned knit and simple tailoring keep the rest of the look quiet.",
  },
  {
    id: "leather-pouch",
    name: "Soft leather pouch bag",
    price: 29500,
    colour: "Taupe (B2270)",
    sku: "MS-B2270-TAU",
    gallery: [
      { src: H1, pos: "50% 40%" },
      { src: H1, zoom: 1.8, origin: "45% 70%" },
      { src: H1, zoom: 1.6, origin: "60% 30%" },
      { src: H4, pos: "50% 30%" },
      { src: E2 },
      { src: E5 },
    ],
    description:
      "A slouchy pouch in soft suede-finish leather, gathered into a slim shoulder strap. It holds the day's essentials and falls easily against the body.",
    details: ["Gathered pouch shape", "Magnetic closure", "Inner zip pocket", "Shoulder strap", "Made in Italy"],
    materials: ["100% Calf leather with a suede finish", "Lining: 100% Cotton"],
    howToStyle: "Carry it over a chunky knit for an easy daytime look, or under the arm with tailoring.",
  },
];

export const getLookProduct = (id: string | null) => LOOK_PRODUCTS.find((p) => p.id === id) ?? null;

/** A look product as a wishlist / cart / history entry. */
export function lookShopItem(p: LookProduct) {
  return { id: p.id, name: p.name, price: p.price, image: p.gallery[0].src, pos: p.gallery[0].pos, href: "/" };
}
