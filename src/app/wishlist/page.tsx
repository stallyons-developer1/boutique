import type { Metadata } from "next";
import { Suspense } from "react";
import Wishlist from "@/components/wishlist/Wishlist";

export const metadata: Metadata = {
  title: "My Wishlist",
  description: "The pieces you have saved at Maison.",
};

export default function WishlistPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Wishlist />
    </Suspense>
  );
}
