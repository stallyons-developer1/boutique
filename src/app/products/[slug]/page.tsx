import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/pdp/ProductDetail";
import Recommendations from "@/components/pdp/Recommendations";
import { catalog, completeTheLook, getCatalogProduct, similarTo } from "@/lib/catalog";

type Params = { params: Promise<{ slug: string }> };

/* Pre-render every product page at build time (great for SEO + speed). */
export function generateStaticParams() {
  return catalog.map((p) => ({ slug: p.slug }));
}

/* Per-product SEO metadata. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = getCatalogProduct(slug);
  if (!product) return { title: "Not found" };
  return {
    title: product.name,
    description: product.description,
    openGraph: { title: product.name, description: product.description, type: "website" },
  };
}

/**
 * Product detail page — laid out after the reference boutique's product page
 * (everything between header and footer): the pinned gallery + details block,
 * the recommendation carousels and the appointment banner, on white.
 */
export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = getCatalogProduct(slug);
  if (!product) notFound();

  return (
    // white page: pull up under the header spacer so no beige band shows
    <div className="-mt-32 bg-white pb-[60px] pt-32">
      <div className="flex flex-col gap-20">
        <ProductDetail product={product} />
        <Recommendations
          groups={[
            { title: "You may also be interested in", items: similarTo(product) },
            { title: "Complete the look", items: completeTheLook(product) },
          ]}
        />
        <AdvisorBanner />
      </div>
    </div>
  );
}

function AdvisorBanner() {
  return (
    <section className="flex flex-col items-center gap-5 pt-[30px] text-[#1a202c]">
      <div className="relative aspect-[390/203] w-full md:aspect-[2560/590]">
        <Image src="/hero/03.jpeg" alt="" fill sizes="100vw" className="object-cover object-center" />
      </div>
      <h2 className="px-6 text-center text-[20px] font-normal leading-[26px] tracking-[1px]">Meet a personal stylist</h2>
      <p className="max-w-[700px] px-6 text-center text-[14px] font-light leading-[17px] tracking-[0.05em] md:px-0">
        Book a private appointment in one of our boutiques. A stylist will set aside pieces in your size, help you
        build a wardrobe around them and arrange any alterations — at your pace, with no obligation.
      </p>
      <Link
        href="/products"
        className="inline-flex min-h-12 items-center justify-center bg-[#262626] px-6 py-3 text-[14px] font-light uppercase leading-[14px] tracking-[1px] text-white transition-colors duration-150 ease-in-out hover:bg-[#e5e5e5] hover:text-[#262626]"
      >
        Book a boutique appointment
      </Link>
    </section>
  );
}
