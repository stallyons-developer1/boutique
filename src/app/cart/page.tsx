import type { Metadata } from "next";
import Cart from "@/components/cart/Cart";

export const metadata: Metadata = {
  title: "Cart",
  description: "Review the pieces in your Maison cart.",
};

export default function CartPage() {
  return <Cart />;
}
