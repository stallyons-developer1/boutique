import type { Metadata } from "next";
import Link from "next/link";
import PageBanner from "@/components/shared/PageBanner";
import { SHIPPING_PAGE } from "@/lib/shipping";

export const metadata: Metadata = {
  title: "Shipping",
  description: "Delivery times and costs, gift packaging, payment on delivery and where we ship.",
};

/**
 * /shipping — modelled on the reference "Shipping" page: the picture banner,
 * then sections of a large title over grey body text. From lg the titles sit
 * left; on phones they are centred over a thin rule.
 */
export default function ShippingPage() {
  return (
    <div className="bg-white text-[#262626]">
      <PageBanner title="Shipping" image="/editorial/4.webp" position="50% 35%" />

      <div className="mx-auto max-w-[1074px] px-4 pb-20 pt-16 sm:px-8 lg:px-0 lg:pb-[90px] lg:pt-[120px]">
        {SHIPPING_PAGE.map((s) => (
          <section key={s.title} className="mb-12 lg:mb-[72px]">
            <h2 className="mb-6 border-b border-[#e5e5e5]! pb-8 pt-2.5 text-center text-[24px] font-normal leading-[29px] tracking-[1px] lg:mb-1 lg:border-0 lg:pb-4 lg:pt-0 lg:text-left lg:text-[32px] lg:leading-[38px] lg:tracking-[1.3px]">
              {s.title}
            </h2>
            <div className="space-y-6 text-[16px] font-light leading-[25px] tracking-[0.6px] text-[#6f6f6f]">
              {s.blocks.map((b, i) => (
                <p key={i}>
                  {b.label && (
                    <>
                      <b className="font-normal">{b.label}</b>
                      <br />
                    </>
                  )}
                  {b.text}
                </p>
              ))}
            </div>
          </section>
        ))}
        <p className="text-[16px] font-light leading-[25px] tracking-[0.6px] text-[#6f6f6f]">
          Questions about a delivery?{" "}
          <Link href="/contact" className="text-[#262626] underline underline-offset-4">
            Contact our client service
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
