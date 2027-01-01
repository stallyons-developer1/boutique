import type { Metadata } from "next";
import LoginPage from "@/components/account/LoginPage";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your account to see your orders, addresses and wishlist.",
};

export default function Login() {
  return <LoginPage />;
}
