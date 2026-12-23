import Image from "next/image";
import { WishTile } from "@/components/shared/WishButton";
import { posOf } from "@/lib/utils";

/**
 * Editorial split panel — a tall feature image pinned on the left while a
 * two-column grid of product cards scrolls past on the right, each card zooming
 * gently on hover with a frosted wishlist heart. Mirrors the reference
 * boutique's "sticky look + scrolling product grid" section: the cards are
 * mixed sizes (some span two rows) for a magazine-like rhythm. On desktop the
 * left image is `sticky` and the right grid (taller than the viewport) drives
 * the scroll. Below lg it switches to the phone composition (trio, feature,
 * mirrored trio). Own imagery + code.
 */
const feature = {
  src: "/editorial/1.webp",
  alt: "Sequinned double-breasted suit",
  pos: "object-top",
};

// right-hand scrolling grid — mixed sizes like the live site; `big` cards span
// two rows so the grid staggers instead of being a uniform block.
const cards: Card[] = [
  { src: "/editorial/4.webp", alt: "Sequinned beanie" , big: true },
  { src: "/hero/01.jpeg", alt: "Suede shoulder bag" },
  { src: "/editorial/3.webp", alt: "Sequinned knit hood"},
  { src: "/editorial/2.webp", alt: "Shearling trapper hat" },
  { src: "/editorial/5.webp", alt: "Metallic slingback heel" },
  { src: "/hero/04.jpeg", alt: "Fur trapper hat" , big: true },
  // { src: "/hero/04.jpeg", alt: "Knit cardigan and felt hat", big: true },
  // { src: "/hero/05.jpeg", alt: "Winter carousel campaign" },
];

const HEART_BASE =
  "absolute z-10 grid place-items-center rounded-full bg-black/25 text-white/85 ring-1 ring-white/20 backdrop-blur-md transition-colors duration-300 group-hover:bg-black/40 group-hover:text-white";
const HEART = { small: `${HEART_BASE} bottom-2 right-2 size-6`, big: `${HEART_BASE} bottom-3 right-3 size-10` };
const ICON = { small: "size-[11px]", big: "size-[17px]" };

const itemOf = (c: { src: string; alt: string; pos?: string }) => ({
  id: `look-${c.src}`,
  name: c.alt,
  image: c.src,
  pos: posOf(c.pos),
  href: "/products",
});

/** `sizes` = how wide the card shows: the big sticky image is half the screen
    on desktop, the masonry cards a quarter (half of the right half). */
function CardImg({ src, pos, sizes }: { src: string; pos?: string; sizes: string }) {
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      className={`object-cover ${pos ?? "object-center"} transition-transform duration-700 ease-out group-hover:scale-[1.04]`}
      draggable={false}
    />
  );
}

type Card = { src: string; alt: string; big?: boolean };

/** One phone-layout tile; `tall` tiles fill both rows of their trio. */
function MobileTile({ c, tall, sizes }: { c: Card; tall?: boolean; sizes: string }) {
  return (
    <WishTile
      heartClassName={HEART.small}
      iconClassName={ICON.small}
      item={itemOf(c)}
      className={`group relative block overflow-hidden rounded-[2px] bg-foreground/5 ${
        tall ? "row-span-2 aspect-[196/400]" : "h-full"
      }`}
    >
      <CardImg src={c.src} sizes={sizes} />
    </WishTile>
  );
}

/** A trio: one tall tile beside two stacked small ones. The tall tile takes
    the wider (60%) column; `flip` puts it on the left instead of the right. */
function MobileTrio({ tall, small, flip }: { tall: Card; small: [Card, Card]; flip?: boolean }) {
  const smallSizes = "40vw";
  const tallSizes = "60vw";
  return (
    <div className={`grid grid-rows-2 gap-2 ${flip ? "grid-cols-[1fr_40%]" : "grid-cols-[40%_1fr]"}`}>
      {flip ? (
        <>
          <MobileTile c={tall} tall sizes={tallSizes} />
          <MobileTile c={small[0]} sizes={smallSizes} />
          <MobileTile c={small[1]} sizes={smallSizes} />
        </>
      ) : (
        <>
          <MobileTile c={small[0]} sizes={smallSizes} />
          <MobileTile c={tall} tall sizes={tallSizes} />
          <MobileTile c={small[1]} sizes={smallSizes} />
        </>
      )}
    </div>
  );
}

/** Below `lg` the section becomes the phone composition: a trio (tall tile on
    the right), the feature image, then a mirrored trio (tall tile on the left),
    all 8px apart inside 24px side margins. */
function MobileEditorialGrid() {
  const bigs = cards.filter((c) => c.big);
  const smalls = cards.filter((c) => !c.big);
  return (
    <section className="snap-start relative w-full bg-background px-6 pb-[100px] pt-10 lg:hidden">
      <div className="flex flex-col gap-2">
        <MobileTrio tall={bigs[0]} small={[smalls[0], smalls[1]]} />
        <WishTile
          heartClassName={HEART.small}
          iconClassName={ICON.small}
          item={itemOf(feature)}
          className="group relative block aspect-[342/480] overflow-hidden rounded-[2px] bg-foreground/5"
        >
          <CardImg src={feature.src} pos={feature.pos} sizes="100vw" />
        </WishTile>
        <MobileTrio tall={bigs[1]} small={[smalls[2], smalls[3]]} flip />
      </div>
    </section>
  );
}

export default function EditorialGrid() {
  return (
    <>
      <MobileEditorialGrid />
      <DesktopEditorialGrid />
    </>
  );
}

function DesktopEditorialGrid() {
  return (
    // `--pad` is the single source of truth for the frame: the section padding,
    // the sticky top offset and the left image height all derive from it, so
    // changing it in ONE place keeps them in sync (change these two values only).
    <section className="snap-start relative hidden w-full bg-background [--pad:3rem] p-[var(--pad)] lg:block">
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-4">
        {/* LEFT — full feature image, pinned (one screen) while the page scrolls */}
        <div className="mb-3 sm:mb-4 lg:sticky lg:top-[var(--pad)] lg:mb-0 lg:h-[calc(100vh_-_2_*_var(--pad))]">
          <WishTile
            heartClassName={HEART.big}
            iconClassName={ICON.big}
            item={itemOf(feature)}
            className="group relative block aspect-[4/5] overflow-hidden rounded-[2px] bg-foreground/5 lg:aspect-auto lg:h-full"
          >
            <CardImg src={feature.src} pos={feature.pos} sizes="(min-width: 1024px) 50vw, 100vw" />
          </WishTile>
        </div>

        {/* RIGHT — masonry columns that scroll with the page. A `big` card is
            sized to exactly the LEFT image height (one screen minus the frame),
            so it reads as a matched pair beside the feature; normal cards keep a
            4:5 ratio. The negative bottom margin cancels the trailing card
            margin so the column ends flush (no extra gap at the bottom). */}
        <div className="columns-2 gap-3 -mb-3 sm:gap-4 sm:-mb-4">
          {cards.map((c) => (
            <WishTile
              heartClassName={HEART.big}
              iconClassName={ICON.big}
              key={c.src}
              item={itemOf(c)}
              className={`group relative mb-3 block break-inside-avoid overflow-hidden rounded-[2px] bg-foreground/5 sm:mb-4 ${
                c.big
                  ? "aspect-[4/5] lg:aspect-auto lg:h-[calc(100vh_-_2_*_var(--pad))]"
                  : "aspect-[4/5]"
              }`}
            >
              <CardImg src={c.src} sizes="(min-width: 1024px) 25vw, 50vw" />
            </WishTile>
          ))}
        </div>
      </div>
    </section>
  );
}
