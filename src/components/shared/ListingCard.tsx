import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/products";
import { formatPrice, posOf } from "@/lib/utils";
import WishButton, { QuickAddButton } from "@/components/shared/WishButton";

/**
 * Product-listing tile, laid out like the reference boutique's ready-to-wear
 * grid: a tall (~5:6.4) image with a frosted wishlist heart top-right, then a
 * name row with a "+" quick-add, the price, and an optional "N colours" line.
 * Colour swatches stand in for photography until real imagery is added.
 */
export default function ListingCard({ product }: { product: Product }) {
  const item = {
    id: `p-${product.slug}`,
    name: product.name,
    price: product.price,
    image: product.image ?? "/editorial/1.webp",
    pos: posOf(product.imagePos),
    href: `/products/${product.slug}`,
  };
  return (
    <div className="group">
      <div className="relative">
      <Link
        href={`/products/${product.slug}`}
        aria-label={product.name}
        className="relative block aspect-[11/14] overflow-hidden bg-[#efedea]"
      >
        {/* product image (swatch fills the frame while it loads / as fallback) */}
        <div
          className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          style={{ backgroundColor: product.color }}
        >
          {product.image && (
            <Image
              src={product.image}
              alt=""
              fill
              sizes="(min-width: 768px) min(33vw, 420px), 50vw"
              className={`object-cover ${product.imagePos ?? "object-center"}`}
              draggable={false}
            />
          )}
        </div>
        {/* thin colour indicator bar, bottom-left */}
        <span aria-hidden className="absolute bottom-3 left-3 h-[2px] w-9 bg-foreground/70" />
      </Link>
      {/* wishlist heart, top-right (always shown on touch screens) */}
      <WishButton
        item={item}
        className="absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-full bg-white/80 text-foreground/80 opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100 sm:right-3 sm:top-3 sm:size-9 [@media(hover:none)]:opacity-100"
        iconClassName="size-3.5 sm:size-4"
      />
      </div>

      {/* name + quick-add */}
      <div className="mt-2 flex items-start justify-between gap-2 sm:mt-3 sm:gap-3">
        <h3 className="text-[15px] font-light leading-[18px] text-foreground sm:text-[16px] sm:leading-snug">
          {product.name}
        </h3>
        <QuickAddButton
          item={item}
          className="mt-0.5 shrink-0 text-foreground/60 transition-colors hover:text-foreground"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </QuickAddButton>
      </div>

      {/* price */}
      <p className="mt-1 text-[13px] font-light text-foreground sm:text-[14px]">
        {formatPrice(product.price)}
      </p>

      {/* colourways */}
      {product.colours && product.colours > 1 && (
        <p className="mt-1 text-[11px] uppercase tracking-[0.08em] text-muted">
          {product.colours} colours
        </p>
      )}
    </div>
  );
}
