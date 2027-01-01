import type { Metadata } from "next";
import Register from "@/components/account/Register";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create your account to save your wishlist, follow your orders and check out faster.",
};

export default function RegisterPage() {
  return <Register />;
}
