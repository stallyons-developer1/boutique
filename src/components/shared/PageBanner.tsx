import Image from "next/image";
import Link from "next/link";

/**
 * Picture banner for the information pages (contact, shipping…), modelled on
 * the reference: a darkened photo with the page title in white and, from lg,
 * a "Home / Page" breadcrumb at the top left. It runs up behind the fixed
 * header, cancelling the header spacer and the page's top padding (-mt-32),
 * so the header's gradient sits on the picture.
 */
export default function PageBanner({
  title,
  image,
  position = "50% 30%",
}: {
  title: string;
  image: string;
  /** CSS object-position for the photo */
  position?: string;
}) {
  return (
    <header className="relative -mt-32 h-[270px] overflow-hidden bg-[#2c2a27] sm:h-[300px] lg:h-[335px]">
      <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" style={{ objectPosition: position }} />
      <div className="absolute inset-0 bg-black/40" aria-hidden />
      <nav aria-label="Breadcrumb" className="absolute left-8 top-36 hidden text-[14px] tracking-[0.6px] text-white lg:block">
        <Link href="/" className="underline-offset-2 hover:underline">
          Home
        </Link>{" "}
        / <span aria-current="page" className="font-medium">{title}</span>
      </nav>
      <div className="absolute inset-x-4 bottom-0 top-[88px] flex items-center justify-center sm:top-28 lg:top-32">
        <h1 className="text-center text-[32px] font-light leading-[38px] tracking-[1.3px] text-white lg:text-[36px] lg:leading-[43px] lg:tracking-[1.5px]">
          {title}
        </h1>
      </div>
    </header>
  );
}
