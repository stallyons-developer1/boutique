import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import ProductListing from "@/components/shared/ProductListing";
import { listing } from "@/lib/listing";

export const metadata: Metadata = {
  title: "Ready to Wear",
  description:
    "Women's ready-to-wear — dresses, knitwear, tailoring and coats cut for an easy, lasting elegance.",
};

export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-background pb-24 pt-6 sm:pt-14">
      <Container>
        {/* breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs tracking-wide text-muted">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="transition-colors hover:text-foreground">
                Women
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="text-foreground">Ready to Wear</li>
          </ol>
        </nav>

        {/* centred heading */}
        <h1 className="my-8 text-center font-serif text-[2rem] leading-tight sm:my-10 sm:text-5xl">
          Ready to Wear
        </h1>

        {/* filters bar → 3-up grid → view more */}
        <ProductListing items={listing} />

        {/* descriptive text */}
        <section className="mx-auto mt-16 max-w-2xl text-center sm:mt-24">
          <p className="text-sm leading-relaxed text-muted">
            Our ready-to-wear is where a considered wardrobe begins &mdash; fluid
            dresses, softly tailored jackets and knitwear spun from cashmere and
            fine alpaca. Each piece starts with the cloth, chosen for the way it
            drapes, wears and lasts, and is made to be layered and returned to,
            season after season: quiet in its detail, generous in its comfort, and
            unhurried in its elegance.
          </p>
        </section>
      </Container>
    </main>
  );
}
