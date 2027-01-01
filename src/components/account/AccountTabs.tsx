"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAccount, type Address } from "@/lib/accountStore";
import { Checkbox, Field, PrimaryBtn, Select, Status, inputCls, primaryCls, tertiarySmCls } from "./ui";

/* ---------- orders ---------- */

export function OrdersCard() {
  return (
    <section className="border border-[#e5e5e5]! px-6 py-8 text-center sm:px-[46px] lg:px-[112px]">
      <h2 className="mb-8 text-[24px] font-normal leading-9 tracking-[1px] lg:text-[32px] lg:leading-[48px] lg:tracking-[1.3px]">
        My Orders and Returns
      </h2>
      <p className="mb-2 text-[16px] font-light leading-[25px] tracking-[0.6px] text-[#6f6f6f] lg:mb-8">
        Follow your orders, returns and exchanges.
      </p>
      <p className="mb-6 text-[16px] font-light leading-[25px] tracking-[0.6px]">
        Every order you place will be listed here, with its delivery and return status.
      </p>
      <Link href="/products" className={cn(primaryCls, "w-full sm:w-auto")}>
        Get inspired
      </Link>
    </section>
  );
}

/* ---------- interests ---------- */

const LINES = [
  { id: "knitwear", label: "Knitwear", image: "/hero/01.jpeg", pos: "50% 30%" },
  { id: "tailoring", label: "Tailoring", image: "/hero/02.jpeg", pos: "50% 25%" },
  { id: "outerwear", label: "Outerwear", image: "/editorial/3.webp", pos: "50% 20%" },
  { id: "evening", label: "Evening", image: "/hero/05.jpeg", pos: "50% 60%" },
  { id: "accessories", label: "Accessories", image: "/editorial/5.webp", pos: "50% 70%" },
  { id: "winter", label: "Winter essentials", image: "/editorial/2.webp", pos: "50% 25%" },
];

export function Interests() {
  const saved = useAccount((s) => s.interests);
  const setInterests = useAccount((s) => s.setInterests);
  const [picked, setPicked] = useState<string[]>(saved);
  const [status, setStatus] = useState("");
  const dirty = picked.length !== saved.length || picked.some((id) => !saved.includes(id));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setInterests(picked);
        setStatus(picked.length ? "Your interests have been saved." : "You will no longer receive suggestions by line.");
      }}
    >
      <h2 className="mb-6 text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px]">Preferred lines</h2>
      <p className="mb-6 text-[16px] font-light leading-[25px]">Choose the lines you love to receive news and personal suggestions about them.</p>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 lg:gap-x-[35px] lg:gap-y-10">
        {LINES.map((l) => {
          const on = picked.includes(l.id);
          return (
            <li key={l.id}>
              <p className="mb-4 text-[15px] font-normal uppercase leading-[26px] tracking-[1px]">{l.label}</p>
              <button
                type="button"
                tabIndex={-1}
                aria-hidden
                onClick={() => {
                  setPicked(on ? picked.filter((x) => x !== l.id) : [...picked, l.id]);
                  setStatus("");
                }}
                className="relative block aspect-[211/183] w-full overflow-hidden bg-[#f3f3f3]"
              >
                <Image
                  src={l.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 22vw, 46vw"
                  className={cn("object-cover transition-transform duration-700 ease-out", on && "scale-[1.04]")}
                  style={{ objectPosition: l.pos }}
                />
              </button>
              <div className="mt-4">
                <Checkbox
                  checked={on}
                  onChange={(v) => {
                    setPicked(v ? [...picked, l.id] : picked.filter((x) => x !== l.id));
                    setStatus("");
                  }}
                >
                  I&apos;m interested<span className="sr-only"> in {l.label}</span>
                </Checkbox>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-10">
        <Status text={status} />
        <PrimaryBtn type="submit" disabled={!dirty} className="w-full sm:w-auto">
          Save changes
        </PrimaryBtn>
      </div>
    </form>
  );
}

/* ---------- addresses ---------- */

const COUNTRIES = ["Pakistan", "United Arab Emirates", "Saudi Arabia", "Qatar", "United Kingdom", "United States", "Canada", "Australia"];

export function Addresses() {
  const addresses = useAccount((s) => s.addresses);
  const removeAddress = useAccount((s) => s.removeAddress);
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [boutique, setBoutique] = useState("");

  if (editing) {
    return <AddressForm address={editing === "new" ? undefined : editing} first={!addresses.length} onDone={() => setEditing(null)} />;
  }

  return (
    <div>
      <h2 className="mb-4 text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px]">Preferred addresses</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:gap-[30px]">
        {addresses.map((a) => (
          <article key={a.id} className="relative flex flex-col bg-[#fafafa] px-8 py-10">
            {a.preferred && (
              <p className="mb-3 text-[11px] uppercase leading-4 tracking-[2px] text-[#6f6f6f]">Preferred</p>
            )}
            <p className="text-[16px] font-normal leading-6 tracking-[0.6px]">
              {a.first} {a.last}
            </p>
            <address className="mb-6 text-[15px] font-light not-italic leading-6 tracking-[0.5px] text-[#56575b]">
              {a.line1}
              <br />
              {a.postcode} {a.city}
              <br />
              {a.country}
              {a.phone && (
                <>
                  <br />
                  {a.phone}
                </>
              )}
            </address>
            <div className="mt-auto flex gap-6">
              <button type="button" onClick={() => setEditing(a)} className={tertiarySmCls}>
                edit
              </button>
              <button type="button" onClick={() => removeAddress(a.id)} className={tertiarySmCls}>
                remove
              </button>
            </div>
          </article>
        ))}
        <Box text="Save your addresses for a quicker checkout.">
          <PrimaryBtn onClick={() => setEditing("new")} className="w-full">
            Add an address
          </PrimaryBtn>
        </Box>
      </div>

      <div className="my-10 h-px bg-[#e5e5e5]" aria-hidden />

      <h2 className="mb-4 text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px]">Preferred boutique</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:gap-[30px]">
        <Box text="Pick a boutique to collect orders and book a fitting with our stylists.">
          <PrimaryBtn
            onClick={() => setBoutique("Choosing a boutique will be possible soon. Our client service can help you in the meantime.")}
            className="w-full"
          >
            Choose a boutique
          </PrimaryBtn>
        </Box>
      </div>
      {boutique && (
        <div className="mt-6">
          <Status text={boutique} />
        </div>
      )}
    </div>
  );
}

function Box({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div className="flex flex-col bg-[#fafafa] px-8 py-10">
      <p className="mb-8 text-[16px] font-normal leading-[25px] tracking-[0.6px] text-[#6f6f6f]">{text}</p>
      <div className="mt-auto">{children}</div>
    </div>
  );
}

type AddressDraft = Omit<Address, "id">;
const EMPTY_ADDRESS: AddressDraft = { first: "", last: "", line1: "", city: "", postcode: "", country: "Pakistan", phone: "", preferred: false };

function AddressForm({ address, first, onDone }: { address?: Address; first: boolean; onDone: () => void }) {
  const profile = useAccount((s) => s.profile);
  const saveAddress = useAccount((s) => s.saveAddress);
  const [a, setA] = useState<AddressDraft>(
    () => address ?? { ...EMPTY_ADDRESS, first: profile?.first ?? "", last: profile?.last ?? "", phone: profile?.phone ?? "", preferred: first },
  );
  const [tried, setTried] = useState(false);
  const set = <K extends keyof AddressDraft>(k: K, v: AddressDraft[K]) => setA((x) => ({ ...x, [k]: v }));

  const need: [keyof AddressDraft, string][] = [
    ["first", "Please enter the first name."],
    ["last", "Please enter the last name."],
    ["line1", "Please enter the address."],
    ["city", "Please enter the city."],
    ["postcode", "Please enter the postal code."],
    ["phone", "Please enter a telephone number."],
  ];
  const errors: Partial<Record<keyof AddressDraft, string>> = {};
  if (tried) for (const [k, msg] of need) if (!String(a[k]).trim()) errors[k] = msg;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (need.some(([k]) => !String(a[k]).trim())) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    saveAddress({ ...a, id: address?.id });
    onDone();
  };

  const text = (k: "first" | "last" | "line1" | "city" | "postcode" | "phone", label: string, auto: string, type = "text") => (
    <Field label={label} error={errors[k]}>
      {(p) => <input {...p} type={type} autoComplete={auto} value={a[k]} onChange={(e) => set(k, e.target.value)} className={inputCls} />}
    </Field>
  );

  return (
    <form noValidate onSubmit={submit}>
      <button type="button" onClick={onDone} className="mb-6 flex items-center gap-1 text-[12px] lowercase leading-[14px] tracking-[1.5px] hover:opacity-60">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <path d="M15 5l-7 7 7 7" />
        </svg>
        back to addresses
      </button>
      <h2 className="mb-6 text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px]">{address ? "Edit address" : "New address"}</h2>
      <div className="grid gap-x-6 sm:grid-cols-2">
        {text("first", "First name", "given-name")}
        {text("last", "Last name", "family-name")}
      </div>
      {text("line1", "Address", "street-address")}
      <div className="grid gap-x-6 sm:grid-cols-2">
        {text("city", "City", "address-level2")}
        {text("postcode", "Postal code", "postal-code")}
      </div>
      <div className="grid gap-x-6 sm:grid-cols-2">
        <Field label="Country">
          {(p) => <Select {...p} value={a.country} onChange={(v) => set("country", v)} options={COUNTRIES} />}
        </Field>
        {text("phone", "Telephone number", "tel", "tel")}
      </div>
      {!first && (
        <div className="mb-8">
          <Checkbox checked={a.preferred} onChange={(v) => set("preferred", v)}>
            Use as my preferred address
          </Checkbox>
        </div>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
        <PrimaryBtn type="submit">Save address</PrimaryBtn>
        <button type="button" onClick={onDone} className={cn(tertiarySmCls, "self-center sm:self-auto")}>
          cancel
        </button>
      </div>
    </form>
  );
}

/* ---------- requests ---------- */

export function Requests() {
  const [kind, setKind] = useState<"product" | "care">("product");
  return (
    <div>
      <h2 className="mb-2 pb-6 text-center text-[24px] font-normal leading-9 tracking-[1px] lg:text-[32px] lg:leading-[38px] lg:tracking-[1.3px]">
        My Requests
      </h2>
      <p className="mx-auto max-w-[390px] pb-12 text-center text-[16px] font-light leading-[20px] tracking-[0.6px]">
        Requests you send us about a piece (availability, sizes, made-to-order) or about caring for it will appear here with our reply.
      </p>
      <div role="tablist" className="mb-8 flex border-b border-[#dee2e6]!">
        {(
          [
            ["product", "Product requests"],
            ["care", "Product care"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={kind === id}
            onClick={() => setKind(id)}
            className={cn(
              "relative flex-1 pb-[15px] text-[12px] uppercase leading-[18px] tracking-[3px] transition-colors duration-200",
              kind === id ? "text-[#262626]" : "text-[#6f6f6f] hover:text-[#262626]",
            )}
          >
            {label}
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-0 -bottom-px h-[3px] bg-[#262626] transition-transform duration-300 ease-out",
                kind === id ? "scale-x-100" : "scale-x-0",
              )}
            />
          </button>
        ))}
      </div>
      <p role="tabpanel" className="py-6 text-center text-[15px] font-light leading-6 tracking-[0.5px] text-[#6f6f6f]">
        {kind === "product" ? "You haven't sent any product requests yet." : "You haven't asked about product care yet."}
      </p>
    </div>
  );
}

/* ---------- cards ---------- */

export function Cards() {
  const [status, setStatus] = useState("");
  return (
    <div>
      <h2 className="mb-4 text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px]">My credit cards</h2>
      <p className="mb-4 text-[16px] leading-6 tracking-[1px]">Save a card here to pay in fewer steps at checkout.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:gap-[30px]">
        <Box text="Your saved cards will appear here, ready for your next order.">
          <PrimaryBtn
            onClick={() => setStatus("Saving cards will be possible once online payments launch. You can still pay by card at checkout.")}
            className="w-full"
          >
            Add a card
          </PrimaryBtn>
        </Box>
      </div>
      {status && (
        <div className="mt-6">
          <Status text={status} />
        </div>
      )}
    </div>
  );
}
