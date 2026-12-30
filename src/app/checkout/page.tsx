import type { Metadata } from "next";
import Checkout from "@/components/checkout/Checkout";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Maison order.",
};

export default function CheckoutPage() {
  return <Checkout />;
}
