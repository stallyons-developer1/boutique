"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CONTACT, CONTACT_HOURS } from "@/lib/contact";
import { Chevron, Field, LANGUAGES, Select, Status, TITLES, emailError, inputCls } from "@/components/account/ui";

/**
 * /contact — modelled on the reference "Contact Us" page.
 *
 * A picture banner (title + breadcrumb) runs up behind the header; below it,
 * on #fafafa, "MAY WE HELP YOU?" and two columns: "Write us your request" (a
 * form whose follow-up questions depend on the type of request) and, beside
 * it, WhatsApp and Telephone support. On phones everything stacks and the
 * form section folds under its heading (open to start with).
 *
 * There is no mail backend yet: when CONTACT.email is set the form opens the
 * visitor's e-mail app with the message filled in, otherwise it points to
 * WhatsApp / phone.
 */

type Kind = "" | "order" | "product" | "styling" | "assistance" | "feedback" | "other";

const KINDS: { id: Exclude<Kind, "">; label: string }[] = [
  { id: "order", label: "Orders, delivery and returns" },
  { id: "product", label: "Product information" },
  { id: "styling", label: "Sizing and styling advice" },
  { id: "assistance", label: "Payment or website help" },
  { id: "feedback", label: "Feedback" },
  { id: "other", label: "Something else" },
];

/** the extra question each type of request asks */
const TOPICS: Partial<Record<Kind, { label: string; options: string[] }>> = {
  order: {
    label: "What is it about?",
    options: ["Delivery status", "Return or exchange", "Cancel an order", "Change the delivery address", "Payment and invoice"],
  },
  product: {
    label: "What would you like to know?",
    options: ["Availability", "Materials and composition", "Care instructions", "Alterations", "Other"],
  },
  assistance: {
    label: "What do you need help with?",
    options: ["Payment", "My account", "Using the website", "Other"],
  },
};

const ICONS = {
  mail: "M3 6h18v12H3zM3.5 6.5l8.5 6.5 8.5-6.5",
  whatsapp: "M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
};

const smallBtn =
  "inline-flex min-h-[42px] w-full items-center justify-center border border-[#262626]! bg-[#262626] px-[33px] py-[11px] text-center text-[12px] font-light uppercase leading-[18px] tracking-[4px] text-white transition-colors duration-150 ease-in hover:bg-white hover:text-[#262626]";

export default function Contact() {
  const [formOpen, setFormOpen] = useState(true);

  return (
    // the banner runs up behind the fixed header (cancelling its spacer and
    // the page's top padding), as on the account pages
    <div className="-mt-32 bg-[#fafafa] text-[#262626]">
      <header className="relative h-[250px] overflow-hidden bg-[#2c2a27] sm:h-[300px] lg:h-[335px]">
        <Image src="/hero/04.jpeg" alt="" fill priority sizes="100vw" className="object-cover object-[50%_30%]" />
        <div className="absolute inset-0 bg-black/40" aria-hidden />
        <nav aria-label="Breadcrumb" className="absolute left-4 top-[104px] hidden text-[14px] tracking-[0.6px] text-white sm:left-8 sm:top-36 lg:block">
          <Link href="/" className="hover:underline">
            Home
          </Link>{" "}
          / <span aria-current="page">Contact Us</span>
        </nav>
        <div className="absolute inset-x-4 bottom-0 top-[88px] flex items-center justify-center sm:top-28 lg:top-32">
          <h1 className="text-[36px] font-light leading-[43px] tracking-[1.5px] text-white">Contact Us</h1>
        </div>
      </header>

      <div className="mx-auto max-w-[970px] px-4 pb-16 pt-8 sm:px-8 lg:px-0 lg:pb-[90px] lg:pt-14">
        <div className="mx-auto max-w-[720px] text-center">
          <h2 className="mb-2 text-[40px] font-extralight uppercase leading-[48px] tracking-[0.9px] lg:text-[54px] lg:leading-[65px] lg:tracking-[1.2px]">
            May we help you?
          </h2>
          <p className="text-[16px] font-light leading-[25px] tracking-[0.6px]">Our client service will be glad to help with anything you need.</p>
        </div>

        <div className="mt-10 grid gap-12 lg:mt-[70px] lg:grid-cols-[453px_1fr] lg:gap-[68px]">
          {/* ---------- write to us ---------- */}
          <section>
            <h3>
              <button
                type="button"
                onClick={() => setFormOpen(!formOpen)}
                aria-expanded={formOpen}
                aria-controls="contact-form"
                className="flex w-full items-center justify-between text-left lg:pointer-events-none"
              >
                <Heading icon={ICONS.mail}>Write us your request</Heading>
                <Chevron open={formOpen} className="lg:hidden" />
              </button>
            </h3>
            <div
              id="contact-form"
              className={cn(
                "grid transition-[grid-template-rows] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-rows-[1fr]",
                formOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className={cn("overflow-hidden lg:overflow-visible", !formOpen && "max-lg:invisible")}>
                <ContactForm />
              </div>
            </div>
          </section>

          {/* ---------- WhatsApp & phone ---------- */}
          <div className="flex flex-col gap-12 lg:max-w-[370px] lg:gap-[52px]">
            <section>
              <Heading icon={ICONS.whatsapp} caps={false}>
                WhatsApp
              </Heading>
              <p className="mb-5 mt-3 text-[16px] font-light leading-6 tracking-[0.6px]">
                Message us on WhatsApp from Monday to Saturday and a member of our team will reply.
              </p>
              <ContactButton href={CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}` : undefined} external>
                Send us a message
              </ContactButton>
            </section>
            <section>
              <Heading icon={ICONS.phone}>Telephone support</Heading>
              <p className="mb-5 mt-3 text-[16px] font-light leading-6 tracking-[0.6px]">{CONTACT_HOURS}</p>
              <ContactButton href={CONTACT.phone ? `tel:${CONTACT.phone.replace(/[^\d+]/g, "")}` : undefined}>
                Call us
                {CONTACT.phone && <span className="block max-lg:hidden">{CONTACT.phone}</span>}
              </ContactButton>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function Heading({ icon, caps = true, children }: { icon: string; caps?: boolean; children: ReactNode }) {
  return (
    <span className="flex items-center">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden className="shrink-0">
        <path d={icon} />
      </svg>
      <span className={cn("pl-4 pt-1 text-[16px] font-normal leading-[19px] tracking-[4px]", caps && "uppercase")}>{children}</span>
    </span>
  );
}

/** the black buttons of the side column; a quiet note until the number is filled in */
function ContactButton({ href, external, children }: { href?: string; external?: boolean; children: ReactNode }) {
  const [note, setNote] = useState(false);
  return (
    <div className="lg:max-w-[309px]">
      {href ? (
        <a href={href} target={external ? "_blank" : undefined} rel="noreferrer" className={smallBtn}>
          <span>{children}</span>
        </a>
      ) : (
        <button type="button" onClick={() => setNote(true)} className={smallBtn}>
          <span>{children}</span>
        </button>
      )}
      {note && (
        <p role="status" className="mt-3 text-[13px] leading-5 tracking-[0.4px] text-[#6f6f6f]">
          Our contact number will be added here shortly.
        </p>
      )}
    </div>
  );
}

/* ---------- the form ---------- */

type Values = {
  kind: Kind;
  topic: string;
  order: string;
  product: string;
  title: string;
  first: string;
  last: string;
  email: string;
  phone: string;
  language: string;
  message: string;
};
const EMPTY: Values = {
  kind: "",
  topic: "",
  order: "",
  product: "",
  title: "",
  first: "",
  last: "",
  email: "",
  phone: "",
  language: "English",
  message: "",
};

function problems(v: Values) {
  const e: Partial<Record<keyof Values, string>> = {};
  if (!v.kind) e.kind = "Please choose the type of request.";
  const topic = TOPICS[v.kind];
  if (topic && !v.topic) e.topic = "Please choose an option.";
  if (v.kind === "order" && !v.order.trim()) e.order = "Please enter your order number.";
  if (!v.title) e.title = "Please select a title.";
  if (!v.first.trim()) e.first = "Please enter your first name.";
  if (!v.last.trim()) e.last = "Please enter your last name.";
  const em = emailError(v.email);
  if (em) e.email = em;
  if (v.phone && !/^\+?[\d\s()-]{7,}$/.test(v.phone.trim())) e.phone = "Please enter a valid telephone number.";
  if (!v.language) e.language = "Please select a language.";
  if (!v.message.trim()) e.message = "Please write your message.";
  return e;
}

function ContactForm() {
  const [v, setV] = useState<Values>(EMPTY);
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState("");
  const errors = tried ? problems(v) : {};
  const topic = TOPICS[v.kind];

  const set = <K extends keyof Values>(k: K, val: Values[K]) => {
    setStatus("");
    setV((x) => ({ ...x, [k]: val, ...(k === "kind" ? { topic: "", order: "", product: "" } : {}) }));
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(problems(v)).length) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    const kind = KINDS.find((k) => k.id === v.kind)?.label ?? "";
    if (CONTACT.email) {
      const details = [
        `Request: ${kind}${v.topic ? ` — ${v.topic}` : ""}`,
        v.order.trim() && `Order number: ${v.order.trim()}`,
        v.product.trim() && `Product: ${v.product.trim()}`,
        `Name: ${v.title} ${v.first.trim()} ${v.last.trim()}`,
        `E-mail: ${v.email.trim()}`,
        v.phone.trim() && `Phone: ${v.phone.trim()}`,
        `Preferred language: ${v.language}`,
      ].filter(Boolean);
      const body = `${details.join("\n")}\n\n${v.message.trim()}`;
      const href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`${kind}${v.topic ? ` — ${v.topic}` : ""}`)}&body=${encodeURIComponent(body)}`;
      window.location.href = href;
      setStatus("Your e-mail app has opened with your message — just press send.");
    } else {
      setStatus("Sending messages from this page will be possible soon. In the meantime, please reach us on WhatsApp or by phone.");
    }
  };

  return (
    <form id="contact" noValidate onSubmit={submit} className="pt-3">
      <p className="mb-2 text-[16px] font-light leading-[19px] tracking-[0.6px]">We will reply to you by e-mail as soon as we can.</p>
      <p className="pb-6 pt-3 text-[14px] font-light leading-[17px] tracking-[0.6px]">Fields marked with an asterisk (*) are required</p>

      <Field label="Type of request" error={errors.kind}>
        {(p) => (
          <div className="relative">
            <select
              {...p}
              value={v.kind}
              onChange={(e) => set("kind", e.target.value as Kind)}
              className={cn(inputCls, "cursor-pointer appearance-none pr-10")}
            >
              <option value="" disabled>
                Select…
              </option>
              {KINDS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </select>
            <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" fill="currentColor">
              <path d="M3 7h18l-9 11z" />
            </svg>
          </div>
        )}
      </Field>

      {/* follow-up questions for the chosen type */}
      <div key={v.kind} className="animate-[note-in_350ms_ease-out]">
        {topic && (
          <Field label={topic.label} error={errors.topic}>
            {(p) => <Select {...p} value={v.topic} onChange={(val) => set("topic", val)} options={topic.options} />}
          </Field>
        )}
        {v.kind === "order" && (
          <Field label="Order number" error={errors.order}>
            {(p) => <input {...p} value={v.order} onChange={(e) => set("order", e.target.value)} className={inputCls} />}
          </Field>
        )}
        {(v.kind === "product" || v.kind === "styling") && (
          <Field label="Product name or code" optional>
            {(p) => <input {...p} value={v.product} onChange={(e) => set("product", e.target.value)} className={inputCls} />}
          </Field>
        )}
      </div>

      <Field label="Title" error={errors.title}>
        {(p) => <Select {...p} value={v.title} onChange={(val) => set("title", val)} options={TITLES} />}
      </Field>
      <Field label="First name" error={errors.first}>
        {(p) => <input {...p} autoComplete="given-name" value={v.first} onChange={(e) => set("first", e.target.value)} className={inputCls} />}
      </Field>
      <Field label="Last name" error={errors.last}>
        {(p) => <input {...p} autoComplete="family-name" value={v.last} onChange={(e) => set("last", e.target.value)} className={inputCls} />}
      </Field>
      <Field label="E-mail" error={errors.email}>
        {(p) => (
          <input {...p} type="email" autoComplete="email" inputMode="email" value={v.email} onChange={(e) => set("email", e.target.value)} className={inputCls} />
        )}
      </Field>
      <Field label="Phone" optional error={errors.phone}>
        {(p) => <input {...p} type="tel" autoComplete="tel" inputMode="tel" value={v.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} />}
      </Field>
      <Field label="Language" error={errors.language}>
        {(p) => <Select {...p} value={v.language} onChange={(val) => set("language", val)} options={LANGUAGES} />}
      </Field>
      <Field label="Message" error={errors.message}>
        {(p) => (
          <textarea
            {...p}
            rows={5}
            placeholder="Write your message here"
            value={v.message}
            onChange={(e) => set("message", e.target.value)}
            className="block h-32 w-full resize-y rounded-none border border-[#262626]! bg-white px-3 py-[14px] text-[16px] leading-6 tracking-[0.6px] text-[#262626] outline-none transition-colors duration-200 placeholder:text-[#6f6f6f] aria-invalid:border-[#922222]!"
          />
        )}
      </Field>

      <p className="-mt-5 mb-3 text-[14px] font-light leading-[21px] tracking-[0.6px]">
        For more information, see our{" "}
        <a href="#" className="underline underline-offset-2">
          Privacy Policy
        </a>
        .
      </p>
      <Status text={status} />
      <button type="submit" className={cn(smallBtn, "sm:w-auto")}>
        Send us an e-mail
      </button>
    </form>
  );
}
