import type { Metadata } from "next";
import Contact from "@/components/contact/Contact";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Write to our client service, message us on WhatsApp or call us.",
};

export default function ContactPage() {
  return <Contact />;
}
