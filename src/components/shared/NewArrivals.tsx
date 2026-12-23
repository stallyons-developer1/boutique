import Image from "next/image";
import Link from "next/link";
import { WishTile } from "@/components/shared/WishButton";
import { posOf } from "@/lib/utils";

/**
 * "New Arrivals" product panel — a centered serif heading + subtitle above a
 * clean three-up grid of portrait product cards, each with a frosted wishlist
 * heart, set over a soft grey→cream wash, with a "Discover more" link below.
 * Mirrors the reference boutique's new-arrivals panel (centered header, three
 * equal 4:5 cards, frosted heart; on phones one big card then a pair). Images are placeholders from our own set —
 * swap the `src` values for real product photos when ready.
 */
const items = [
  { src: "/hero/02.jpeg", alt: "Sequinned tailored suit", pos: "object-top" },
  { src: "/editorial/3.webp", alt: "Sequinned knit hood", pos: "object-top" },
  { src: "/hero/04.jpeg", alt: "Knit cardigan and felt hat", pos: "object-top" },
];

const HEART =
  "absolute bottom-2 right-2 z-10 grid size-7 place-items-center rounded-full bg-black/20 text-white/90 ring-1 ring-white/20 backdrop-blur-md transition-colors duration-300 group-hover:bg-black/35 sm:bottom-3 sm:right-3 sm:size-10";

type Item = (typeof items)[number];

function Card({ p, sizes, className = "" }: { p: Item; sizes: string; className?: string }) {
  return (
    <WishTile
      item={{ id: `new-${p.src}`, name: p.alt, image: p.src, pos: posOf(p.pos), href: "/products" }}
      heartClassName={HEART}
      iconClassName="size-3 sm:size-[17px]"
      className={`group relative block aspect-[4/5] overflow-hidden rounded-[2px] bg-foreground/5 ${className}`}
    >
      <Image
        src={p.src}
        alt=""
        fill
        sizes={sizes}
        className={`object-cover ${p.pos} transition-transform duration-700 ease-out group-hover:scale-[1.04]`}
        draggable={false}
      />
    </WishTile>
  );
}

function DiscoverLink({ className }: { className: string }) {
  return (
    <Link
      href="/products"
      className={`group items-center gap-1.5 text-sm text-foreground/90 transition-colors hover:text-foreground ${className}`}
    >
      Discover More New Arrivals
      <span className="transition-transform duration-300 group-hover:translate-x-0.5">&rsaquo;</span>
    </Link>
  );
}

export default function NewArrivals() {
  return (
    <section className="snap-start relative flex min-h-screen w-full flex-col justify-center overflow-hidden">
      {/* soft vertical wash: light grey at the top fading into the page's cream */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#cecbc4] via-[#e7e3db] to-background" />

      <div className="mx-auto flex w-full max-w-[1240px] flex-col pb-24 pt-28 sm:px-6">
        {/* centered heading + subtitle */}
        <header className="px-6 text-center sm:px-0">
          <h2 className="font-serif text-[2rem] leading-tight text-foreground sm:text-[2.5rem]">
            New Arrivals for Women
          </h2>
          <p className="mt-3 text-base text-foreground/55 sm:text-lg">
            Discover fresh pieces for you
          </p>
        </header>

        {/* Desktop: three equal 4:5 cards. Phone: the first card alone inside
            50px margins with the "Discover more" link under it, then the other
            two side by side, edge to edge. */}
        <div className="mt-10 sm:mt-14 sm:grid sm:grid-cols-3 sm:gap-8">
          <div className="mb-[52px] px-[50px] sm:contents">
            <Card p={items[0]} sizes="(min-width: 640px) min(33vw, 400px), calc(100vw - 100px)" />
            <DiscoverLink className="mt-2 inline-flex sm:hidden" />
          </div>
          <div className="flex sm:contents">
            {items.slice(1).map((p) => (
              <Card key={p.src} p={p} sizes="(min-width: 640px) min(33vw, 400px), 50vw" className="flex-1" />
            ))}
          </div>
        </div>

        {/* discover-more link, aligned under the first card */}
        <DiscoverLink className="mt-6 hidden self-start sm:inline-flex" />
      </div>
    </section>
  );
}
