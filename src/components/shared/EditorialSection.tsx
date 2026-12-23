"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "next/link";

/** Full-bleed editorial panel with an interactive "look" selector — pick a
 *  thumbnail and the hero image cross-fades to it. Own imagery + copy. */
const looks = [
  { img: "/editorial/1.webp", label: "Knitwear" },
  { img: "/editorial/2.webp", label: "Outerwear" },
  { img: "/editorial/3.webp", label: "Tailoring" },
  { img: "/editorial/4.webp", label: "Accessories" },
  { img: "/editorial/5.webp", label: "Footwear" },
];

export default function EditorialSection() {
  const [active, setActive] = useState(0);

  return (
    <section className="snap-start relative min-h-screen w-full overflow-hidden bg-neutral-900 text-white">
      {/* full-bleed background, cross-fading between the selected looks */}
      <div className="absolute inset-0">
        {looks.map((l, i) => (
          <Image
            key={i}
            src={l.img}
            alt=""
            fill
            sizes="100vw"
            className={`object-cover object-top transition-opacity duration-[800ms] ease-out ${
              i === active ? "opacity-100" : "opacity-0"
            }`}
            draggable={false}
          />
        ))}
        {/* phones: the text sits over the photo's centre, so veil it a little
            (as the reference does); desktop keeps the clean photo */}
        <div className="absolute inset-0 bg-black/30 sm:hidden" />
        {/* legibility washes: darker on the left + bottom where the text sits */}
        {/* <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" /> */}
      </div>

      {/* content column — phones: centred text + thumbnails at the bottom
          (reference mobile layout); sm+: text top-left, thumbnails bottom-left */}
      <div className="relative z-10 flex h-svh min-h-[560px] flex-col px-5 pb-[148px] pt-20 sm:h-auto sm:min-h-screen sm:px-12 sm:pb-0 sm:pt-0 lg:px-28">
        <div className="mb-5 mt-auto text-center sm:mb-0 sm:mt-0 sm:max-w-xl sm:pt-36 sm:text-left">
          <h2 className="font-serif text-[2rem] leading-[1.1] sm:text-6xl sm:leading-[1.04]">
            Made for
            <br />
            the moment
          </h2>
          <p className="mx-auto mt-2.5 max-w-sm text-[13px] leading-[18px] text-white/80 sm:mx-0 sm:mt-5 sm:text-base">
            Standout pieces, chosen for the evenings that matter.
          </p>
          <Link
            href="/products"
            className="mt-[22px] inline-flex items-center rounded-full bg-black/35 px-8 py-3.5 text-sm tracking-wide sm:mt-8 text-[#eae3d5] backdrop-blur-2xl transition-colors duration-300 hover:bg-black/45"
          >
            Explore the edit
          </Link>
        </div>

        {/* thumbnail "look" selector (bottom-left) */}
        <div className="mx-auto flex gap-0.5 sm:mx-0 sm:mt-auto sm:gap-6 sm:pb-44">
          {looks.map((l, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={l.label}
              aria-pressed={i === active}
              className="relative shrink-0 px-1 py-[5px] transition duration-300 sm:p-2.5"
            >
              {/* active frame — frosted white-bordered overlay, fades in on active */}
              <div
                className={`pointer-events-none absolute inset-0 border border-white bg-white/10 backdrop-blur-2xl transition-opacity duration-300 ease-linear ${
                  i === active ? "opacity-100" : "opacity-0"
                }`}
              />
              <div className="relative h-[78px] w-[58px] overflow-hidden sm:h-42 sm:w-30">
                <Image
                  src={l.img}
                  alt=""
                  fill
                  sizes="120px"
                  className="object-cover"
                  draggable={false}
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
