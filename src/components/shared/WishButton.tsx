"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { flyHeart } from "@/lib/flyHeart";
import { useShop, type ShopItem } from "@/lib/shopStore";
import { cn } from "@/lib/utils";

/**
 * Wishlist heart for product cards. Saving fills the heart and sends one
 * flying into the header icon; pressing again takes the piece off the list.
 * `className` positions/styles the round button; `iconClassName` sizes the glyph.
 */
export default function WishButton({
  item,
  className,
  iconClassName = "size-[17px]",
}: {
  item: ShopItem;
  className?: string;
  iconClassName?: string;
}) {
  const saved = useShop((s) => s.wishlist.some((w) => w.id === item.id));
  const toggleWish = useShop((s) => s.toggleWish);
  return (
    <button
      type="button"
      onClick={(e) => {
        if (!saved) flyHeart(e.currentTarget);
        toggleWish(item);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
      className={className}
    >
      <svg
        className={iconClassName}
        viewBox="0 0 24 24"
        fill={saved ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  );
}

/**
 * A linked image card with a wishlist heart on top. The heart is a sibling of
 * the link (a button can't live inside a link), so the wrapper takes the
 * card's layout classes and the link covers it.
 */
export function WishTile({
  item,
  href = "/products",
  className,
  heartClassName,
  iconClassName,
  children,
}: {
  item: ShopItem;
  href?: string;
  className?: string;
  heartClassName?: string;
  iconClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("relative", className)}>
      <Link href={href} aria-label={item.name} className="absolute inset-0 block">
        {children}
      </Link>
      <WishButton item={item} className={heartClassName} iconClassName={iconClassName} />
    </div>
  );
}


/** The "+" on a listing card: puts the piece in the cart (the bag preview
    under the header icon flashes to confirm). */
export function QuickAddButton({ item, className, children }: { item: ShopItem; className?: string; children: ReactNode }) {
  const addToCart = useShop((s) => s.addToCart);
  return (
    <button type="button" aria-label={`Add ${item.name} to cart`} onClick={() => addToCart(item)} className={className}>
      {children}
    </button>
  );
}
