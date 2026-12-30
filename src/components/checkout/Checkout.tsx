"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cartCount, cartSubtotal, useShop, type CartLine } from "@/lib/shopStore";
import { cn, formatPrice } from "@/lib/utils";
import { Logo } from "@/components/shared/Logo";
import Drawer from "@/components/pdp/Drawer";

/**
 * Checkout, laid out after the reference boutique's one-page checkout:
 * four numbered steps stacked as an accordion (only the current one is open,
 * finished ones collapse to a summary with an EDIT link), the step list on
 * top doubling as navigation, and the bag summary pinned in a fixed column on
 * the right (on phones it opens from the "In the cart" bar as an overlay).
 *
 * There is no payment backend yet: confirming validates every step, empties
 * the bag and shows the order confirmation. Card details are only checked in
 * the browser, never stored or sent anywhere.
 */

const STEPS = ["E-mail address", "Shipping", "Information", "Payment"] as const;
const FREE_SHIPPING_FROM = 10000;
const SHIPPING_FEE = 500;
const BOUTIQUES = ["Lahore", "Karachi", "Islamabad"];
const COUNTRIES = ["Pakistan", "United Arab Emirates", "Saudi Arabia", "Qatar", "United Kingdom", "United States", "Canada"];
const TITLES = ["Mr.", "Ms.", "Miss", "Mrs."];
// fill these in to make the help links live
const CONTACT = { phone: "", whatsapp: "", email: "" };

type Person = { title: string; first: string; last: string; phone: string };
type Address = Person & { address: string; city: string; zip: string; state: string; country: string };
type Form = {
  email: string;
  method: "home" | "boutique";
  boutique: string;
  contact: Person;
  packaging: "signature" | "gift" | "essential";
  message: string;
  ship: Address;
  sameBilling: boolean;
  bill: Address;
  pay: "card" | "cod";
  card: { number: string; expiry: string; cvv: string; holder: string };
  terms: boolean;
};
type Errors = Record<string, string>;
type Order = { id: string; lines: CartLine[]; subtotal: number; shipping: number; email: string; form: Form };

const emptyAddress: Address = { title: "", first: "", last: "", phone: "", address: "", city: "", zip: "", state: "", country: "Pakistan" };
const initial: Form = {
  email: "",
  method: "home",
  boutique: "",
  contact: { title: "", first: "", last: "", phone: "" },
  packaging: "signature",
  message: "",
  ship: { ...emptyAddress },
  sameBilling: true,
  bill: { ...emptyAddress },
  pay: "card",
  card: { number: "", expiry: "", cvv: "", holder: "" },
  terms: false,
};

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_RE = /^\+?[0-9][0-9\s/-]{6,19}$/;
const REQUIRED = "This field is required.";

function personErrors(p: Person, prefix: string, e: Errors) {
  if (!p.title) e[`${prefix}.title`] = "Select a title.";
  if (!p.first.trim()) e[`${prefix}.first`] = REQUIRED;
  if (!p.last.trim()) e[`${prefix}.last`] = REQUIRED;
  if (!p.phone.trim()) e[`${prefix}.phone`] = REQUIRED;
  else if (!PHONE_RE.test(p.phone.trim())) e[`${prefix}.phone`] = "Enter a valid phone number.";
}

function addressErrors(a: Address, prefix: string, e: Errors, full: boolean) {
  personErrors(a, prefix, e);
  if (!a.address.trim()) e[`${prefix}.address`] = REQUIRED;
  if (full) {
    if (!a.city.trim()) e[`${prefix}.city`] = REQUIRED;
    if (!a.zip.trim()) e[`${prefix}.zip`] = REQUIRED;
    else if (!/^[0-9A-Za-z -]{3,10}$/.test(a.zip.trim())) e[`${prefix}.zip`] = "Enter a valid postal code.";
    if (!a.state.trim()) e[`${prefix}.state`] = REQUIRED;
  } else if (!a.country) e[`${prefix}.country`] = REQUIRED;
}

const luhn = (digits: string) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = +digits[digits.length - 1 - i];
    if (i % 2) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return sum % 10 === 0;
};

function validate(step: number, f: Form): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!f.email.trim()) e.email = REQUIRED;
    else if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid e-mail address.";
  }
  if (step === 1 && f.method === "boutique") {
    if (!f.boutique) e.boutique = "Error: select an item from the list to proceed.";
    personErrors(f.contact, "contact", e);
  }
  if (step === 2) {
    if (f.method === "home") {
      addressErrors(f.ship, "ship", e, true);
      if (!f.sameBilling) addressErrors(f.bill, "bill", e, false);
    } else addressErrors(f.bill, "bill", e, false);
  }
  if (step === 3) {
    if (f.pay === "card") {
      const digits = f.card.number.replace(/\s/g, "");
      if (!digits) e["card.number"] = REQUIRED;
      else if (!/^\d{13,19}$/.test(digits) || !luhn(digits)) e["card.number"] = "Enter a valid card number.";
      const m = /^(\d{2})\/(\d{2})$/.exec(f.card.expiry);
      const now = new Date();
      if (!f.card.expiry) e["card.expiry"] = REQUIRED;
      else if (!m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1]) <= now) e["card.expiry"] = "Enter a valid expiry date.";
      if (!f.card.cvv) e["card.cvv"] = REQUIRED;
      else if (!/^\d{3,4}$/.test(f.card.cvv)) e["card.cvv"] = "Enter a valid security code.";
      if (!f.card.holder.trim()) e["card.holder"] = REQUIRED;
    }
    if (!f.terms) e.terms = "Error: To proceed, you are required to confirm that you have read and accepted the Terms of Sale.";
  }
  return e;
}

const newOrderId = () => `MSN-${Date.now().toString(36).toUpperCase()}`;

/** "Oat / M" → colour + size; a plain size otherwise */
const attrs = (l: CartLine) => {
  const [a, b] = (l.size ?? "").split(" / ");
  return b ? { colour: a, size: b } : { colour: undefined, size: a || "One Size" };
};

export default function Checkout() {
  const cart = useShop((s) => s.cart);
  const hydrated = useShop((s) => s.hydrated);
  const clearCart = useShop((s) => s.clearCart);

  // the header (which normally loads the saved bag) is not on this page
  useEffect(() => {
    if (!useShop.getState().hydrated) void useShop.persist.rehydrate();
  }, []);

  const [stage, setStage] = useState(0);
  const [done, setDone] = useState<boolean[]>([false, false, false, false]);
  const [form, setForm] = useState<Form>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [packOpen, setPackOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  const lines = order?.lines ?? cart;
  const subtotal = order?.subtotal ?? cartSubtotal(cart);
  const shipping = order?.shipping ?? (subtotal >= FREE_SHIPPING_FROM || subtotal === 0 ? 0 : SHIPPING_FEE);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setIn = <K extends "contact" | "ship" | "bill" | "card">(k: K, field: keyof Form[K], v: string) =>
    setForm((f) => ({ ...f, [k]: { ...f[k], [field]: v } }));
  const clearError = (key: string) =>
    setErrors((e) => {
      if (!e[key]) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });

  const goTo = (i: number) => {
    setErrors({});
    setStage(i);
    requestAnimationFrame(() => {
      const el = sectionRefs.current[i];
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const next = () => {
    const e = validate(stage, form);
    setErrors(e);
    if (Object.keys(e).length) {
      // bring the first problem into view
      requestAnimationFrame(() => {
        const bad = document.querySelector<HTMLElement>("[aria-invalid=true]");
        bad?.focus({ preventScroll: true });
        bad?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    const d = [...done];
    d[stage] = true;
    setDone(d);
    if (stage < 3) goTo(stage + 1);
    else placeOrder();
  };

  const placeOrder = () => {
    setOrder({ id: newOrderId(), lines: cart, subtotal, shipping, email: form.email.trim(), form });
    clearCart();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const fieldProps = (key: string, value: string, onChange: (v: string) => void) => ({
    id: `co-${key}`,
    value,
    error: errors[key],
    onChange: (v: string) => {
      onChange(v);
      clearError(key);
    },
  });

  /* ---------- states before the form ---------- */
  if (!hydrated && !order) return <Shell lines={[]} subtotal={0} shipping={0} />;

  if (order) {
    return (
      <Shell lines={order.lines} subtotal={order.subtotal} shipping={order.shipping} summaryOpen={summaryOpen} setSummaryOpen={setSummaryOpen}>
        <section className="mt-8 rounded-lg border border-[#d2d2d2]! bg-white p-6 lg:mt-[42px]">
          <h2 className="text-[20px] font-light leading-[26px] text-[#262626]">Thank you for your order</h2>
          <p className="mt-4 text-[14px] leading-[18px] text-[#56575b] lg:text-[18px] lg:leading-7">
            Your order <strong className="font-normal text-[#262626]">{order.id}</strong> has been received. A confirmation
            will be sent to <strong className="font-normal text-[#262626]">{order.email}</strong>.
          </p>
          <p className="mt-3 text-[14px] font-light leading-[18px] text-[#56575b]">
            {order.form.method === "home"
              ? `Delivering to ${order.form.ship.first} ${order.form.ship.last}, ${order.form.ship.address}, ${order.form.ship.city}.`
              : `Ready for collection at our ${order.form.boutique} boutique.`}{" "}
            {order.form.pay === "cod" ? "You will pay on delivery." : ""}
          </p>
          <div className="mt-6 flex justify-center">
            <Link href="/products" className={primaryBtn}>
              Continue shopping
            </Link>
          </div>
        </section>
      </Shell>
    );
  }

  if (cart.length === 0) {
    return (
      <Shell lines={[]} subtotal={0} shipping={0}>
        <section className="mt-8 rounded-lg border border-[#d2d2d2]! bg-white p-6 text-center lg:mt-[42px]">
          <h2 className="text-[20px] font-light leading-[26px] text-[#262626]">Your cart is empty</h2>
          <p className="mt-3 text-[14px] leading-[18px] text-[#56575b]">Add a piece to your cart to proceed to checkout.</p>
          <div className="mt-6 flex justify-center">
            <Link href="/products" className={primaryBtn}>
              Continue shopping
            </Link>
          </div>
        </section>
      </Shell>
    );
  }

  /* ---------- the four steps ---------- */
  const boutique = form.method === "boutique";
  const step3Title = boutique ? "Invoice address" : "Information";

  return (
    <Shell lines={lines} subtotal={subtotal} shipping={shipping} summaryOpen={summaryOpen} setSummaryOpen={setSummaryOpen}>
      {/* step list */}
      <nav aria-label="Checkout steps" className="mb-[14px] lg:mb-2 lg:mt-[26px]">
        <ol className="pdp-noscroll flex overflow-x-auto py-4">
          {STEPS.map((s, i) => {
            const reachable = i === stage || done[i] || (i < stage);
            return (
              <li key={s} className="mr-2.5 shrink-0 last:mr-0 lg:mr-[30px]">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => reachable && goTo(i)}
                  aria-current={i === stage ? "step" : undefined}
                  className={cn(
                    "block whitespace-nowrap text-[14px] leading-[18px] lg:text-[18px] lg:leading-7 disabled:cursor-auto",
                    i === stage ? "font-normal text-[#262626]" : done[i] ? "font-light text-[#262626]" : "font-light text-[#767373]",
                  )}
                >
                  {i + 1}. {i === 2 ? step3Title : s}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* 1. e-mail */}
      <Step
        n={0}
        title={STEPS[0]}
        stage={stage}
        done={done[0]}
        onEdit={() => goTo(0)}
        refFn={(el) => (sectionRefs.current[0] = el)}
        summary={<SummaryText lines={[form.email]} />}
      >
        <p className="mb-6 text-[14px] leading-[18px] text-[#56575b] lg:text-[18px] lg:leading-7">
          Enter your e-mail address to proceed to checkout. We will send your order confirmation and delivery updates here.
        </p>
        <Field label="E-mail address" type="email" autoComplete="email" {...fieldProps("email", form.email, (v) => set("email", v))} onEnter={next} />
        <ContinueButton onClick={next}>Continue</ContinueButton>
      </Step>

      {/* 2. shipping method */}
      <Step
        n={1}
        title={STEPS[1]}
        stage={stage}
        done={done[1]}
        onEdit={() => goTo(1)}
        refFn={(el) => (sectionRefs.current[1] = el)}
        summary={
          <SummaryText
            lines={[
              boutique ? `Pick up in boutique — ${form.boutique}` : `Delivery at home in 3–5 working days — ${shipping ? formatPrice(shipping) : "Free"}`,
              `Packaging: ${PACKAGING[form.packaging].name}`,
            ]}
          />
        }
      >
        <h3 className={mainTitle}>Shipping method</h3>
        <div className="flex flex-wrap gap-x-8 gap-y-3" role="radiogroup" aria-label="Shipping method">
          <Radio name="method" checked={!boutique} onChange={() => set("method", "home")} label="Receive at home" upper />
          <Radio name="method" checked={boutique} onChange={() => set("method", "boutique")} label="Pick up in boutique" upper />
        </div>

        {!boutique ? (
          <div className="mt-6 border-t border-[#d2d2d2]! pt-6">
            <p className="mb-4 text-[14px] leading-[18px] text-[#6f6f6f]">
              We offer free shipping on all orders over {formatPrice(FREE_SHIPPING_FROM)}.
            </p>
            <div className="flex items-center justify-between">
              <Radio name="courier" checked onChange={() => {}} label="Standard delivery — 3 to 5 working days" />
              <span className="text-[14px] font-light text-[#262626]">{shipping ? formatPrice(shipping) : "Free"}</span>
            </div>
          </div>
        ) : (
          <div className="mt-6 border-t border-[#d2d2d2]! pt-6">
            <h3 className={mainTitle}>Shipping information</h3>
            <label htmlFor="co-boutique" className={labelCls}>
              Boutique<span aria-hidden> *</span>
            </label>
            <div className="relative">
              <select
                id="co-boutique"
                value={form.boutique}
                aria-invalid={!!errors.boutique}
                onChange={(e) => {
                  set("boutique", e.target.value);
                  clearError("boutique");
                }}
                className={cn(inputCls, "mb-0 appearance-none pr-10", errors.boutique && "border-[#922222]!")}
              >
                <option value="">Choose a Boutique</option>
                {BOUTIQUES.map((b) => (
                  <option key={b} value={b}>
                    Maison {b}
                  </option>
                ))}
              </select>
              <Chevron className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" />
            </div>
            <div className="mb-[25px]">
              {errors.boutique && <p className="mt-1 text-[12px] leading-5 tracking-[0.5px] text-[#922222]">{errors.boutique}</p>}
            </div>
            <h3 className={mainTitle}>Contact details</h3>
            <PersonFields prefix="contact" p={form.contact} errors={errors} onChange={(k, v) => setIn("contact", k, v)} clearError={clearError} />
          </div>
        )}

        <div className="mt-6 border-t border-[#d2d2d2]! pt-6">
          <p className="mb-4 text-[16px] uppercase leading-5 tracking-[2px] text-[#262626]">Packaging</p>
          <Checkbox
            id="co-packaging"
            checked={form.packaging !== "signature" || !!form.message}
            onChange={() => setPackOpen(true)}
            label={
              form.packaging === "signature" && !form.message
                ? "Discover the types of packaging available for your order."
                : `${PACKAGING[form.packaging].name}${form.message ? " with a message" : ""} — change`
            }
          />
        </div>
        <ContinueButton onClick={next}>Continue</ContinueButton>
      </Step>

      {/* 3. information / invoice address */}
      <Step
        n={2}
        title={step3Title}
        stage={stage}
        done={done[2]}
        onEdit={() => goTo(2)}
        refFn={(el) => (sectionRefs.current[2] = el)}
        summary={
          boutique ? (
            <SummaryText label="Invoice address" lines={[`${form.bill.title} ${form.bill.first} ${form.bill.last}`, form.bill.address, form.bill.country, form.bill.phone]} />
          ) : (
            <SummaryText
              label="Delivery address"
              lines={[
                `${form.ship.title} ${form.ship.first} ${form.ship.last}`,
                form.ship.address,
                `${form.ship.city} ${form.ship.zip}, ${form.ship.state}`,
                "Pakistan",
                form.ship.phone,
              ]}
            />
          )
        }
      >
        {!boutique ? (
          <>
            <span className={mainTitle}>Where do you want your order to be shipped?</span>
            <span className="mb-[30px] block text-[16px] font-light leading-5 text-[#56575b]">
              You are shopping from our Pakistan online boutique. We currently deliver to addresses in Pakistan.
            </span>
            <AddressFields prefix="ship" a={form.ship} errors={errors} onChange={(k, v) => setIn("ship", k, v)} clearError={clearError} full />
            <Checkbox
              id="co-same"
              checked={form.sameBilling}
              onChange={(v) => set("sameBilling", v)}
              label="The delivery address is the same as the invoice address"
            />
            {!form.sameBilling && (
              <div className="mt-6 border-t border-[#d2d2d2]! pt-6">
                <span className={mainTitle}>Billing address</span>
                <AddressFields prefix="bill" a={form.bill} errors={errors} onChange={(k, v) => setIn("bill", k, v)} clearError={clearError} />
              </div>
            )}
          </>
        ) : (
          <>
            <span className={mainTitle}>Invoice address</span>
            <span className="mb-[30px] block text-[16px] font-light leading-5 text-[#56575b]">
              Your order will be ready at Maison {form.boutique}. Please enter the address for the invoice.
            </span>
            <AddressFields prefix="bill" a={form.bill} errors={errors} onChange={(k, v) => setIn("bill", k, v)} clearError={clearError} />
          </>
        )}
        <ContinueButton onClick={next}>Continue</ContinueButton>
      </Step>

      {/* 4. payment */}
      <Step n={3} title={STEPS[3]} stage={stage} done={false} onEdit={() => goTo(3)} refFn={(el) => (sectionRefs.current[3] = el)}>
        <h3 className="mb-4 text-[16px] uppercase leading-5 tracking-[2px] text-[#262626]">Payment method</h3>
        <div className="flex flex-col border-t border-[#d2d2d2]!">
          <PayOption checked={form.pay === "card"} onSelect={() => set("pay", "card")} label="Cards">
            <div className="grid grid-cols-2 gap-x-4 pt-4">
              <Field
                className="col-span-2"
                label="Card number"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 5678 9012 3456"
                {...fieldProps("card.number", form.card.number, (v) =>
                  setIn("card", "number", v.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ")),
                )}
              />
              <Field
                label="Expiration date"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/YY"
                {...fieldProps("card.expiry", form.card.expiry, (v) => {
                  const d = v.replace(/\D/g, "").slice(0, 4);
                  setIn("card", "expiry", d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
                })}
              />
              <Field
                label="CVV code"
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder="3 digits"
                {...fieldProps("card.cvv", form.card.cvv, (v) => setIn("card", "cvv", v.replace(/\D/g, "").slice(0, 4)))}
              />
              <Field
                className="col-span-2"
                label="Card holder"
                autoComplete="cc-name"
                {...fieldProps("card.holder", form.card.holder, (v) => setIn("card", "holder", v))}
              />
            </div>
          </PayOption>
          <PayOption checked={form.pay === "cod"} onSelect={() => set("pay", "cod")} label="Cash on delivery">
            <p className="pt-3 text-[14px] font-light leading-[18px] text-[#56575b]">
              Pay in cash when your order arrives. Available for deliveries within Pakistan.
            </p>
          </PayOption>
        </div>

        <MoreInfo />

        <div className="mt-6">
          <Checkbox
            id="co-terms"
            checked={form.terms}
            invalid={!!errors.terms}
            onChange={(v) => {
              set("terms", v);
              clearError("terms");
            }}
            label="*By confirming the order you accept the Maison terms of sale."
          />
          {errors.terms && <p className="mt-2 text-[12px] leading-5 tracking-[0.5px] text-[#922222]">{errors.terms}</p>}
        </div>
        <ContinueButton onClick={next}>Confirm and complete purchase</ContinueButton>
      </Step>

      <Drawer open={packOpen} onClose={() => setPackOpen(false)} label="Packaging">
        <PackagingPanel
          value={form.packaging}
          message={form.message}
          onSave={(p, m) => {
            setForm((f) => ({ ...f, packaging: p, message: m }));
            setPackOpen(false);
          }}
        />
      </Drawer>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */
/* layout                                                               */

function Shell({
  lines,
  subtotal,
  shipping,
  summaryOpen = false,
  setSummaryOpen,
  children,
}: {
  lines: CartLine[];
  subtotal: number;
  shipping: number;
  summaryOpen?: boolean;
  setSummaryOpen?: (v: boolean) => void;
  children?: ReactNode;
}) {
  const count = cartCount(lines);
  return (
    <div className="min-h-screen bg-[#fafafa] text-[#262626]">
      {/* desktop: logo only */}
      <header className="hidden py-5 lg:block">
        <Link href="/" aria-label="Maison home" className="mx-auto block w-fit text-[#262626]">
          <Logo className="h-[63px] w-[199px]" />
        </Link>
      </header>

      <div className="w-full px-[15px] pb-32 lg:px-[25px] lg:pb-10 xl:px-10">
        {/* phones: bag bar */}
        <button
          type="button"
          onClick={() => setSummaryOpen?.(true)}
          className="flex w-full items-center border-b border-[#262626]! py-4 text-left lg:hidden"
        >
          <span className="text-[25px] leading-[29px]">In the cart</span>
          <span className="ml-auto mr-2 text-[16px] leading-5 text-[#6f6f6f]">
            {count} {count === 1 ? "item" : "items"}
          </span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
            <path d="M12 4v16M4 12h16" />
          </svg>
        </button>

        <div className="lg:pr-[40.28vw]">
          {children}
          {children && <InfoBlock />}
          {/* phones: total under the steps */}
          {count > 0 && (
            <div className="mt-6 flex justify-between text-[16px] leading-5 text-[#6f6f6f] md:hidden">
              <span className="uppercase">Total</span>
              <span>{formatPrice(subtotal + shipping)}</span>
            </div>
          )}
        </div>
      </div>

      <footer className="hidden h-[77px] items-center px-[125px] lg:flex">
        <p className="text-[16px] leading-[25px] tracking-[0.5px] text-[#6f6f6f]">© 2026 Maison. All rights reserved.</p>
      </footer>

      {/* desktop: bag summary, fixed on the right */}
      <aside className="fixed inset-y-0 right-0 z-10 hidden w-[33.6vw] border-l border-[#d2d2d2]! bg-white lg:block">
        <OrderSummary lines={lines} subtotal={subtotal} shipping={shipping} />
      </aside>

      {/* phones: the same summary as an overlay */}
      <SummaryOverlay open={summaryOpen} onClose={() => setSummaryOpen?.(false)}>
        <OrderSummary lines={lines} subtotal={subtotal} shipping={shipping} />
      </SummaryOverlay>
    </div>
  );
}

function SummaryOverlay({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your cart"
      aria-hidden={!open}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        "fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(17,17,17,0.8)] transition-opacity duration-300 lg:hidden",
        open ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <div className={cn("relative h-[80vh] w-full bg-white transition-transform duration-300", open ? "translate-y-0" : "translate-y-6")}>
        {children}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close cart summary"
          tabIndex={open ? 0 : -1}
          className="absolute bottom-0 left-1/2 grid size-[45px] -translate-x-1/2 translate-y-1/2 place-items-center rounded-full bg-white shadow-[0_1px_3px_rgba(16,24,40,0.15)]"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function OrderSummary({ lines, subtotal, shipping }: { lines: CartLine[]; subtotal: number; shipping: number }) {
  const count = cartCount(lines);
  const [peek, setPeek] = useState<CartLine | null>(null);
  return (
    <div className="flex h-full flex-col">
      <h2 className="mx-[18px] mb-0.5 mt-[18px] border-b border-[#d2d2d2]! pb-[9px] text-[24px] font-normal leading-7 lg:m-0 lg:px-[34px] lg:py-[26px]">
        Your cart ({count} {count === 1 ? "item" : "items"})
      </h2>
      <div className="pdp-noscroll flex-1 overflow-y-auto px-[18px] lg:px-[34px]">
        {lines.map((l, i) => {
          const a = attrs(l);
          return (
            <button
              key={l.key}
              type="button"
              onClick={() => setPeek(l)}
              className={cn("flex w-full items-center py-2 text-left", i < lines.length - 1 && "border-b border-[#d2d2d2]!")}
            >
              <span className="relative h-20 w-[63px] shrink-0 overflow-hidden bg-[#efedea]">
                <Image src={l.image} alt="" fill sizes="63px" className="object-cover" style={{ objectPosition: l.pos ?? "center" }} />
              </span>
              <span className="min-w-0 flex-1 pl-4">
                <span className="mb-1 block text-[16px] leading-5">{l.name}</span>
                <span className="flex pb-1 text-[12px] font-light leading-[14px]">
                  <span className="w-1/2">{a.colour ? `Color: ${a.colour}` : `Qty: ${l.qty}`}</span>
                  <span className="w-1/2 border-l border-[#d2d2d2]! pl-2.5">Size: {a.size}</span>
                </span>
                <span className="mt-1.5 block text-[12px] leading-[14px]">
                  {formatPrice((l.price ?? 0) * l.qty)}
                  {a.colour && l.qty > 1 && <span className="font-light"> · Qty {l.qty}</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="border-t border-[#d2d2d2]! bg-[#fafafa] p-6 lg:bg-transparent lg:px-11 lg:py-8">
        <div className="flex justify-between">
          <span className="pb-4 text-[18px] uppercase leading-7">Subtotal</span>
          <span className="pb-4 text-[14px] font-light leading-7">{formatPrice(subtotal)}</span>
        </div>
        <div className="border-t border-[#d2d2d2]! pt-4">
          <div className="flex justify-between text-[14px] leading-[18px]">
            <span>Shipment</span>
            <span className="font-light">{shipping ? formatPrice(shipping) : "Free"}</span>
          </div>
          <p className="mt-2 text-[12px] font-light leading-[14px]">3 to 5 working days after receipt of order confirmation</p>
        </div>
        <div className="mt-4 flex items-baseline justify-between border-t border-[#d2d2d2]! pt-4">
          <span className="text-[24px] uppercase leading-7">
            Total <span className="text-[14px] font-light normal-case text-[#6f6f6f]">Taxes inc.</span>
          </span>
          <span className="text-[14px] leading-7">{formatPrice(subtotal + shipping)}</span>
        </div>
      </div>

      {/* a line opens its details on the side, like a quick view */}
      <Drawer open={!!peek} onClose={() => setPeek(null)} label="Product details">
        {peek && (
          <div className="pt-1">
            <div className="relative aspect-[3/4] w-full max-w-[360px] overflow-hidden bg-[#efedea]">
              <Image src={peek.image} alt={peek.name} fill sizes="360px" className="object-cover" style={{ objectPosition: peek.pos ?? "center" }} />
            </div>
            <h3 className="mt-6 text-[20px] font-normal leading-[26px] tracking-[1px]">{peek.name}</h3>
            <p className="mt-2 text-[16px] leading-5 text-[#6f6f6f]">{formatPrice(peek.price ?? 0)}</p>
            <div className="mt-4 flex flex-col gap-2 text-[14px] font-light leading-[17px]">
              {attrs(peek).colour && <span>Color: {attrs(peek).colour}</span>}
              <span>Size: {attrs(peek).size}</span>
              <span>Quantity: {peek.qty}</span>
            </div>
            {peek.href && (
              <Link href={peek.href} className="mt-6 inline-block border-b border-[#262626]! pb-1 text-[12px] font-light uppercase tracking-[3px]">
                View product page
              </Link>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}

function InfoBlock() {
  const links = [
    { label: "Call us", href: CONTACT.phone ? `tel:${CONTACT.phone}` : undefined, icon: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" },
    { label: "WhatsApp", href: CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}` : undefined, icon: "M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z" },
    { label: "Contact us by e-mail", href: CONTACT.email ? `mailto:${CONTACT.email}` : undefined, icon: "M3 6h18v12H3zM3.5 6.5l8.5 6.5 8.5-6.5" },
  ];
  return (
    <div className="mt-6 flex flex-col gap-4 border-t border-[#d2d2d2]! pt-6 xl:flex-row xl:gap-0">
      <div className="flex flex-col gap-4 xl:w-1/3 xl:border-r xl:border-[#d2d2d2]! xl:pr-2.5">
        <p className="flex gap-1.5 text-[14px] leading-[21px] text-[#6f6f6f]">
          <BoxIcon />
          <span>
            We offer free shipping on all orders over <strong className="font-bold">{formatPrice(FREE_SHIPPING_FROM)}</strong>.
          </span>
        </p>
        <p className="flex gap-1.5 text-[14px] leading-[21px] text-[#6f6f6f]">
          <ReturnIcon />
          <span>
            You have <strong className="font-bold">14 days</strong> from delivery to return or exchange any unworn piece.
          </span>
        </p>
      </div>
      <div className="xl:w-2/3 xl:pl-2.5">
        <h2 className="mb-2 text-[16px] font-normal uppercase leading-5 text-[#56575b]">May we help you?</h2>
        <p className="mb-5 text-[14px] leading-[18px] text-[#6f6f6f] xl:mb-4">
          Our client service is available Monday to Saturday, 10 a.m. to 7 p.m. (PKT), to help with sizing, delivery and anything
          about your order.
        </p>
        <ul className="flex flex-wrap gap-4">
          {links.map((l) => (
            <li key={l.label} className="flex-1 last:w-full last:flex-none xl:flex-none">
              <a href={l.href} className="flex items-center gap-1.5 xl:gap-1">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
                  <path d={l.icon} />
                </svg>
                <span className="border-b border-[#262626]! text-[14px] leading-4">{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* steps                                                                */

function Step({
  n,
  title,
  stage,
  done,
  onEdit,
  refFn,
  summary,
  children,
}: {
  n: number;
  title: string;
  stage: number;
  done: boolean;
  onEdit: () => void;
  refFn: (el: HTMLElement | null) => void;
  summary?: ReactNode;
  children: ReactNode;
}) {
  const active = n === stage;
  const collapsedDone = done && !active;
  return (
    <section
      ref={refFn}
      aria-labelledby={`co-step-${n}`}
      className={cn(
        "relative mb-4 scroll-mt-4 bg-white xl:mb-6",
        active ? "rounded-t-lg" : "rounded-lg border border-[#d2d2d2]!",
      )}
    >
      <div className={cn("flex items-center justify-between rounded-t-lg p-4", active && "bg-[#262626]")}>
        <h2
          id={`co-step-${n}`}
          className={cn(
            "text-[20px] font-normal leading-[26px] xl:font-light",
            active ? "text-white" : collapsedDone ? "text-[#262626]" : "text-[#797676]",
          )}
        >
          {n + 1}. {title}
        </h2>
        {collapsedDone && (
          <button type="button" onClick={onEdit} className="flex items-center gap-2 border-b border-[#262626]! pb-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
              <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
            </svg>
            <span className="pt-0.5 text-[12px] font-light uppercase leading-[14px]">Edit</span>
          </button>
        )}
      </div>
      {active && <div className="p-4 xl:p-6">{children}</div>}
      {collapsedDone && summary && <div className="px-4 pb-4">{summary}</div>}
    </section>
  );
}

function SummaryText({ label, lines }: { label?: string; lines: string[] }) {
  return (
    <div className="text-[14px] font-light leading-[20px] text-[#56575b]">
      {label && <p className="mb-1 text-[12px] uppercase tracking-[1px] text-[#262626]">{label}</p>}
      {lines.filter((l) => l.trim()).map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* form controls                                                        */

const labelCls = "block pb-1 text-[14px] font-light leading-[21px] text-[#262626]";
const inputCls =
  "mb-[25px] block h-[42px] w-full rounded-none border border-[#989494]! bg-transparent px-4 text-[16px] font-light tracking-[0.6px] text-[#262626] outline-none transition-[border-color] duration-150 ease-in placeholder:text-[#6f6f6f] focus:border-[#262626]!";
const mainTitle = "mb-[15px] block text-[18px] font-normal leading-7 text-[#56575b]";
const primaryBtn =
  "flex h-12 w-full max-w-[343px] items-center justify-center border border-[#262626]! bg-[#262626] px-4 text-[12px] font-light uppercase tracking-[2.4px] text-white transition-colors duration-150 ease-in xl:hover:border-[#e5e5e5]! xl:hover:bg-[#e5e5e5] xl:hover:text-[#262626] disabled:opacity-20";

function Field({
  id,
  label,
  value,
  onChange,
  error,
  className,
  onEnter,
  required = true,
  ...rest
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  className?: string;
  onEnter?: () => void;
  required?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "id">) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelCls}>
        {label}
        {required && <span aria-hidden> *</span>}
      </label>
      <input
        id={id}
        value={value}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && onEnter) {
            e.preventDefault();
            onEnter();
          }
        }}
        className={cn(inputCls, error && "border-[#922222]!")}
        {...rest}
      />
      {error && (
        <p id={`${id}-err`} className="-mt-5 mb-1 min-h-5 text-[12px] leading-5 tracking-[0.5px] text-[#922222]">
          {error}
        </p>
      )}
    </div>
  );
}

function Radio({
  name,
  checked,
  onChange,
  label,
  upper,
  invalid,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  upper?: boolean;
  invalid?: boolean;
}) {
  return (
    <label className="relative inline-flex cursor-pointer items-center">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer absolute size-5 opacity-0" />
      <span
        aria-hidden
        className={cn(
          "relative size-5 shrink-0 rounded-full border transition-colors duration-150 ease-in after:absolute after:inset-[-1px] after:rounded-full after:bg-[#262626] after:transition-transform after:duration-150 after:ease-in peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1e90ff]",
          checked ? "after:scale-[0.6]" : "after:scale-0",
          invalid ? "border-[#922222]!" : "border-[#262626]!",
        )}
      />
      <span className={cn("pl-2 text-[14px] leading-[22px] tracking-[1px] text-[#262626]", upper && "uppercase")}>{label}</span>
    </label>
  );
}

function Checkbox({
  id,
  checked,
  onChange,
  label,
  invalid,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  invalid?: boolean;
}) {
  return (
    <label htmlFor={id} className="relative flex cursor-pointer items-start">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer absolute size-5 opacity-0" aria-invalid={invalid} />
      <span
        aria-hidden
        className={cn(
          "relative mt-px size-5 shrink-0 border after:absolute after:inset-[3px] after:bg-[#262626] after:transition-opacity after:duration-150 after:ease-in peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#1e90ff]",
          checked ? "after:opacity-100" : "after:opacity-0",
          invalid ? "border-[#922222]!" : "border-[#262626]!",
        )}
      />
      <span className="pl-2 text-[14px] leading-[22px] tracking-[1px] text-[#262626]">{label}</span>
    </label>
  );
}

type FieldsProps<T> = {
  prefix: string;
  errors: Errors;
  onChange: (k: keyof T, v: string) => void;
  clearError: (k: string) => void;
};

function TitleRadios({ prefix, value, errors, onChange, clearError }: { value: string } & FieldsProps<Person>) {
  const err = errors[`${prefix}.title`];
  return (
    <div className="mb-[25px]">
      <p className={labelCls}>
        Title<span aria-hidden> *</span>
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1" role="radiogroup" aria-label="Title">
        {TITLES.map((t) => (
          <Radio
            key={t}
            name={`${prefix}-title`}
            checked={value === t}
            invalid={!!err}
            onChange={() => {
              onChange("title", t);
              clearError(`${prefix}.title`);
            }}
            label={t}
          />
        ))}
      </div>
      {err && <p className="mt-1 text-[12px] leading-5 tracking-[0.5px] text-[#922222]">{err}</p>}
    </div>
  );
}

function PersonFields({ prefix, p, errors, onChange, clearError }: { p: Person } & FieldsProps<Person>) {
  const f = (k: keyof Person) => ({
    id: `co-${prefix}-${k}`,
    value: p[k],
    error: errors[`${prefix}.${k}`],
    onChange: (v: string) => {
      onChange(k, v);
      clearError(`${prefix}.${k}`);
    },
  });
  return (
    <>
      <TitleRadios prefix={prefix} value={p.title} errors={errors} onChange={onChange} clearError={clearError} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="First Name" autoComplete="given-name" maxLength={60} {...f("first")} />
        <Field label="Last Name" autoComplete="family-name" maxLength={60} {...f("last")} />
        <Field className="sm:col-span-2" label="Phone" type="tel" autoComplete="tel" maxLength={20} placeholder="+92 300 1234567" {...f("phone")} />
      </div>
    </>
  );
}

function AddressFields({ prefix, a, errors, onChange, clearError, full }: { a: Address; full?: boolean } & FieldsProps<Address>) {
  const f = (k: keyof Address) => ({
    id: `co-${prefix}-${k}`,
    value: a[k],
    error: errors[`${prefix}.${k}`],
    onChange: (v: string) => {
      onChange(k, v);
      clearError(`${prefix}.${k}`);
    },
  });
  return (
    <>
      <TitleRadios prefix={prefix} value={a.title} errors={errors} onChange={onChange as FieldsProps<Person>["onChange"]} clearError={clearError} />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="First Name" autoComplete={`${prefix === "ship" ? "shipping" : "billing"} given-name`} maxLength={150} {...f("first")} />
        <Field label="Last Name" autoComplete={`${prefix === "ship" ? "shipping" : "billing"} family-name`} maxLength={150} {...f("last")} />
        <Field className="sm:col-span-2" label="Phone" type="tel" autoComplete="tel" maxLength={20} placeholder="+92 300 1234567" {...f("phone")} />
        <Field className="sm:col-span-2" label="Address" autoComplete={`${prefix === "ship" ? "shipping" : "billing"} street-address`} maxLength={60} {...f("address")} />
        {full ? (
          <>
            <Field label="City" autoComplete="shipping address-level2" maxLength={60} {...f("city")} />
            <Field label="Postal code" autoComplete="shipping postal-code" maxLength={10} {...f("zip")} />
            <Field className="sm:col-span-2" label="Province" autoComplete="shipping address-level1" placeholder="e.g. Punjab" {...f("state")} />
            <p className="-mt-2 mb-6 text-[14px] font-light text-[#262626] sm:col-span-2">Country: Pakistan</p>
          </>
        ) : (
          <div className="sm:col-span-2">
            <label htmlFor={`co-${prefix}-country`} className={labelCls}>
              Country<span aria-hidden> *</span>
            </label>
            <div className="relative">
              <select
                id={`co-${prefix}-country`}
                value={a.country}
                onChange={(e) => onChange("country", e.target.value)}
                className={cn(inputCls, "appearance-none pr-10")}
              >
                {COUNTRIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <Chevron className="pointer-events-none absolute right-4 top-[13px]" />
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function PayOption({ checked, onSelect, label, children }: { checked: boolean; onSelect: () => void; label: string; children: ReactNode }) {
  return (
    <div className="border-b border-[#d2d2d2]! py-4">
      <Radio name="pay" checked={checked} onChange={onSelect} label={label} />
      {checked && children}
    </div>
  );
}

function MoreInfo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-6 border-b border-[#d2d2d2]! pb-4">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between text-left">
        <span className="text-[14px] leading-[18px] text-[#262626]">More information about payments</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
          <path d="M4 12h16" />
          <path d="M12 4v16" className={cn("origin-center transition-transform duration-300", open && "scale-y-0")} />
        </svg>
      </button>
      <div className={cn("grid transition-[grid-template-rows] duration-300 ease-in-out", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden">
          <p className="pt-3 text-[14px] font-light leading-[18px] text-[#56575b]">
            Card payments are protected by your bank&apos;s secure authentication, which may ask you to approve the purchase. Your
            card is charged only when your order is confirmed; with cash on delivery you pay the courier when the parcel arrives.
          </p>
        </div>
      </div>
    </div>
  );
}

function ContinueButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    // phones: pinned to the bottom of the screen in a sheet
    <div className="flex justify-center py-6 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:rounded-t-[20px] max-lg:border-t max-lg:border-[#d2d2d2]! max-lg:bg-white max-lg:px-[15px] max-lg:shadow-[0_1px_3px_rgba(16,24,40,0.1),0_1px_2px_rgba(16,24,40,0.06)]">
      <button type="button" onClick={onClick} className={cn(primaryBtn, "max-lg:max-w-none")}>
        {children}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* packaging                                                            */

const PACKAGING = {
  signature: {
    name: "Signature packaging",
    text: "Our ivory box tied with a cotton ribbon, with tissue paper inside. Bags and accessories travel in their own dust bag.",
  },
  gift: {
    name: "Gift packaging",
    text: "The signature box in a deeper gift shade, with a card for your message. Prices are left out of the parcel.",
  },
  essential: {
    name: "Essential packaging",
    text: "Fewer materials: your order arrives in the outer shipping box only, with each piece wrapped in tissue.",
  },
} as const;

function PackagingPanel({
  value,
  message,
  onSave,
}: {
  value: Form["packaging"];
  message: string;
  onSave: (p: Form["packaging"], m: string) => void;
}) {
  const [p, setP] = useState(value);
  const [withMsg, setWithMsg] = useState(!!message);
  const [msg, setMsg] = useState(message);
  return (
    <div className="pt-1">
      <h3 className="text-[20px] font-normal uppercase leading-[26px] tracking-[1px]">Packaging</h3>
      <p className="mt-4 text-[14px] font-[350] leading-[17px] tracking-[0.05em] text-[#56575b]">
        Every order is packed by hand in our studio, in boxes made from recycled and responsibly sourced paper.
      </p>
      <div className="mt-6 flex flex-col gap-5">
        {(Object.keys(PACKAGING) as Form["packaging"][]).map((k) => (
          <div key={k}>
            <Radio name="packaging" checked={p === k} onChange={() => setP(k)} label={PACKAGING[k].name} />
            <p className="mt-1 pl-7 text-[13px] font-light leading-[17px] text-[#6f6f6f]">{PACKAGING[k].text}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 border-t border-[#d2d2d2]! pt-6">
        <p className="text-[16px] leading-5 text-[#262626]">Do you want to add a message?</p>
        <div className="mt-4 flex flex-col gap-3">
          <Radio name="msg" checked={!withMsg} onChange={() => setWithMsg(false)} label="No message" />
          <Radio name="msg" checked={withMsg} onChange={() => setWithMsg(true)} label="Write a message" />
        </div>
        {withMsg && (
          <>
            <textarea
              value={msg}
              maxLength={250}
              rows={4}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="Write a message"
              className="mt-4 w-full resize-none border border-[#989494]! bg-transparent p-3 text-[14px] font-light outline-none focus:border-[#262626]!"
            />
            <p className="text-right text-[12px] font-light text-[#6f6f6f]">{msg.length}/250</p>
          </>
        )}
      </div>
      <div className="mt-8 flex justify-center">
        <button type="button" onClick={() => onSave(p, withMsg ? msg.trim() : "")} className={primaryBtn}>
          Save and continue
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* icons                                                                */

function Chevron({ className }: { className?: string }) {
  return (
    <svg className={cn("size-4", className)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M5 9l7 7 7-7" />
    </svg>
  );
}

function BoxIcon() {
  return (
    <svg className="mt-0.5 shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round">
      <path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
      <path d="M3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6" />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg className="mt-0.5 shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}
