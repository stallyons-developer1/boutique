import { getCatalogProduct } from "@/lib/catalog";
import type { CartLine } from "@/lib/shopStore";

/** shipping is free from this subtotal, otherwise a flat fee */
export const FREE_SHIPPING_FROM = 10000;
export const SHIPPING_FEE = 500;
export const shippingFor = (subtotal: number) => (subtotal >= FREE_SHIPPING_FROM || subtotal === 0 ? 0 : SHIPPING_FEE);

/** the most of one line that can be ordered */
export const MAX_QTY = 10;

/** "Oat / M" → colour + size; a plain size otherwise */
export function lineAttrs(l: CartLine) {
  const [a, b] = (l.size ?? "").split(" / ");
  return b ? { colour: a, size: b } : { colour: undefined, size: a || "One Size" };
}

/** the catalogue entry behind a cart line or saved piece (from its product link or id) */
export function productForLine(l: { id: string; href?: string }) {
  const slug = l.href?.match(/^\/products\/([^/?#]+)/)?.[1] ?? (l.id.startsWith("p-") ? l.id.slice(2) : undefined);
  return slug ? getCatalogProduct(slug) : undefined;
}
