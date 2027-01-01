"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAccount } from "@/lib/accountStore";
import { Chevron, HelpBlock, primaryCls, tertiaryCls, tertiarySmCls } from "./ui";
import MyInformation from "./MyInformation";
import { Addresses, Cards, Interests, OrdersCard, Requests } from "./AccountTabs";

/**
 * /account — the client area, modelled on the reference.
 *
 * A picture banner carries the current section's title (white, extra-light).
 * Below it, from lg: a #fafafa side column (My Account menu, logout, "May we
 * help you?") and the section on the right. On phones the side column folds
 * into a "My Account ⌄" bar that opens the menu.
 *
 * Sections switch in place (the address bar keeps #section so a reload or a
 * shared link lands on the same one). My Wishlist opens the wishlist page.
 * Without a signed-in client the page sends you to /login.
 */

export type Tab = "dashboard" | "info" | "interests" | "orders" | "wishlist" | "addresses" | "requests" | "cards";

const MENU: { id: Tab; label: string; title: string }[] = [
  { id: "dashboard", label: "Dashboard", title: "Welcome" },
  { id: "info", label: "My Information", title: "My Information" },
  { id: "interests", label: "My Interests", title: "My Interests" },
  { id: "orders", label: "My orders and returns", title: "Orders and Returns" },
  { id: "wishlist", label: "My Wishlist", title: "My Wishlist" },
  { id: "addresses", label: "My Addresses", title: "My Addresses" },
  { id: "requests", label: "My Requests", title: "My Requests" },
  { id: "cards", label: "My Credit Cards", title: "My Credit Cards" },
];
const isTab = (v: string): v is Tab => MENU.some((m) => m.id === v && v !== "wishlist");

export default function Account() {
  const router = useRouter();
  const hydrated = useAccount((s) => s.hydrated);
  const signedIn = useAccount((s) => s.signedIn);
  const signOut = useAccount((s) => s.signOut);

  const [tab, setTab] = useState<Tab>("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const firstPaint = useRef(true);

  // no client → log in first (and come back here). Signing out from this page
  // (logout, deactivate) navigates on its own, so it doesn't redirect here.
  const wasIn = useRef(false);
  useEffect(() => {
    if (!hydrated) return;
    if (signedIn) wasIn.current = true;
    else if (!wasIn.current) router.replace("/login?rurl=1");
  }, [hydrated, signedIn, router]);

  // open the section named in the address bar
  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1);
      setTab(isTab(h) ? h : "dashboard");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // each section fades up; on phones bring its top into view
  useLayoutEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false;
      return;
    }
    const el = contentRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], {
      duration: reduce ? 1 : 420,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
    const top = el.getBoundingClientRect().top;
    if (top < 72 || top > window.innerHeight * 0.6) {
      window.scrollBy({ top: top - 96, behavior: reduce ? "auto" : "smooth" });
    }
  }, [tab]);

  const go = (t: Tab) => {
    setMenuOpen(false);
    if (t === "wishlist") {
      router.push("/wishlist");
      return;
    }
    setTab(t);
    history.replaceState(null, "", t === "dashboard" ? window.location.pathname : `#${t}`);
  };

  const logout = () => {
    signOut();
    router.push("/");
  };

  if (!hydrated || !signedIn) return <div className="-mt-16 min-h-[80vh] bg-white" />;

  const current = MENU.find((m) => m.id === tab) ?? MENU[0];

  return (
    // the banner runs up behind the fixed header (cancelling its spacer and
    // the page's top padding), so the header's dark gradient sits on the picture
    <div className="-mt-32 bg-white text-[#262626]">
      {/* ---------- banner ---------- */}
      <header className="relative h-[270px] overflow-hidden bg-[#2c2a27] sm:h-[320px] lg:h-[400px]">
        <Image
          src="/hero/02.jpeg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_18%]"
        />
        <div className="absolute inset-0 bg-black/35" aria-hidden />
        <div className="absolute inset-x-4 bottom-0 top-[88px] flex sm:top-28 lg:top-36 flex-col items-center justify-center text-center text-white">
          <h1 key={current.title} className="animate-[acct-title_600ms_cubic-bezier(0.22,1,0.36,1)_both] text-[32px] font-extralight leading-[38px] tracking-[1.2px] lg:text-[54px] lg:leading-[65px] lg:tracking-[2px]">
            {current.title}
          </h1>
          {tab === "orders" && <p className="mt-2 text-[16px] font-light tracking-[0.7px] lg:text-[18px]">No orders placed yet</p>}
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 lg:grid lg:grid-cols-[342fr_714fr] lg:gap-[30px] lg:px-[57px]">
        {/* ---------- side column ---------- */}
        <aside className="-mx-4 bg-[#fafafa] sm:-mx-8 lg:mx-0 lg:my-12 lg:self-start lg:p-10">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="account-menu"
            className="flex w-full items-center justify-between px-4 py-8 text-left sm:px-8 lg:pointer-events-none lg:p-0"
          >
            <span className="text-[16px] font-normal leading-[18.5px] tracking-[4px]">My Account</span>
            <Chevron open={menuOpen} className="size-6 lg:hidden" />
          </button>

          <div
            id="account-menu"
            className={cn(
              "grid transition-[grid-template-rows] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-rows-[1fr]",
              menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
            )}
          >
            <div className="overflow-hidden px-4 sm:px-8 lg:overflow-visible lg:px-0">
              <nav aria-label="My account">
                <ul className="pl-4 pt-2 lg:pt-6">
                  {MENU.map((m) => {
                    const active = m.id === tab;
                    return (
                      <li key={m.id}>
                        <button
                          type="button"
                          onClick={() => go(m.id)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "block w-full py-[14px] text-left text-[18px] leading-7 tracking-[0.7px] transition-colors duration-200 lg:py-4",
                            active ? "font-normal text-[#262626]" : "font-light text-[#6f6f6f] hover:text-[#262626]",
                          )}
                        >
                          {m.label}
                        </button>
                      </li>
                    );
                  })}
                  <li className="flex items-center gap-3 pt-2">
                    <button type="button" onClick={logout} className={cn(tertiarySmCls, "my-2")}>
                      logout
                    </button>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4.5 20.5c.8-3.6 3.9-5.8 7.5-5.8s6.7 2.2 7.5 5.8z" strokeLinejoin="round" />
                    </svg>
                  </li>
                </ul>
              </nav>
              <div className="mt-4 h-px bg-[#e5e5e5]" aria-hidden />
              <HelpBlock className="pb-10 pt-12 lg:pb-0" />
            </div>
          </div>
        </aside>

        {/* ---------- section ---------- */}
        <div ref={contentRef} className="pb-[60px] pt-10 lg:pt-12">
          {tab === "dashboard" && <Dashboard go={go} />}
          {tab === "info" && <MyInformation />}
          {tab === "interests" && <Interests />}
          {tab === "orders" && <OrdersCard />}
          {tab === "addresses" && <Addresses />}
          {tab === "requests" && <Requests />}
          {tab === "cards" && <Cards />}
          <p className="mt-12 text-[12px] font-light leading-4 tracking-[0.4px] text-[#6f6f6f]">
            Your account is saved on this device for now; full online accounts are coming soon.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- dashboard ---------- */

function Dashboard({ go }: { go: (t: Tab) => void }) {
  return (
    <>
      <OrdersCard />
      <div className="mt-8 grid gap-8 lg:mt-10 lg:grid-cols-2 lg:gap-[30px]">
        <Card title="My Interests" text="Tell us which collections you love and we'll keep you posted on new arrivals and pieces picked for you.">
          <div>
            <button type="button" onClick={() => go("interests")} className={cn(tertiaryCls, "my-2")}>
              Edit
            </button>
          </div>
        </Card>
        <Card title="My Addresses" text="Keep your delivery addresses ready for a quicker checkout.">
          <button type="button" onClick={() => go("addresses")} className={cn(primaryCls, "mt-auto w-full")}>
            View addresses
          </button>
        </Card>
      </div>
    </>
  );
}

function Card({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col border border-[#e5e5e5]! px-6 py-8 lg:px-[57px] lg:pb-[54px] lg:pt-10">
      <h2 className="mb-4 text-[24px] font-normal leading-9 tracking-[1px] lg:text-[32px] lg:leading-[48px] lg:tracking-[1.3px]">{title}</h2>
      <p className="mb-8 text-[16px] font-light leading-[25px] tracking-[0.6px] text-[#6f6f6f]">{text}</p>
      {children}
    </section>
  );
}

