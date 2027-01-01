"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useShop } from "@/lib/shopStore";
import { useAccount } from "@/lib/accountStore";
import {
  Consent,
  Field,
  HelpBlock,
  NATIONALITIES,
  PasswordInput,
  PrimaryBtn,
  Select,
  TITLES,
  emailError,
  inputCls,
  type Choice,
} from "./ui";

/**
 * /register — two-step sign-up modelled on the reference.
 *
 * Left (#fafafa): a step header with a progress rule (3px bar over a 1px
 * track: half on step 1, full on step 2), then
 *   1/2  e-mail + CONTINUE
 *   2/2  "e-mail entered ✎", Complete registration: password (with a live
 *        checklist of its rules), title, first / last name, nationality, two
 *        privacy choices (agree / do not agree), CREATE ACCOUNT.
 * Right (#f3f3f3): "Discover the advantages…" accordion (open from lg, closed
 * on phones) and "May we help you?" with the client-service links.
 *
 * Fields are checked on submit, then on every change (as on the reference and
 * in the log in drawer). A complete form opens the (browser-only) account and
 * goes to /account.
 */

const ADVANTAGES = [
  "Hear first about new arrivals, private previews and gift ideas.",
  "Follow your orders and returns in one place.",
  "Check out in a few taps with your saved details.",
  "Keep your addresses and wishlist on every device.",
  "Save your sizes for suggestions that fit.",
];

type Details = {
  password: string;
  title: string;
  first: string;
  last: string;
  nationality: string;
  news: Choice;
  tailor: Choice;
};
const EMPTY: Details = { password: "", title: "", first: "", last: "", nationality: "", news: "", tailor: "" };

function passwordRules(pw: string, email: string) {
  return [
    { label: "At least 8 characters", ok: pw.length >= 8 },
    { label: "At least one number", ok: /\d/.test(pw) },
    { label: "At least one capital letter", ok: /[A-Z]/.test(pw) },
    { label: "At least one lowercase letter", ok: /[a-z]/.test(pw) },
    { label: "Different from your e-mail", ok: !!pw && pw.toLowerCase() !== email.trim().toLowerCase() },
  ];
}

export default function Register() {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [tried1, setTried1] = useState(false);
  const [d, setD] = useState<Details>(EMPTY);
  const [tried2, setTried2] = useState(false);
  const openPanel = useShop((s) => s.openPanel);
  const register = useAccount((s) => s.register);
  const router = useRouter();

  const stepRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const firstPaint = useRef(true);

  // each step fades up into place; the page scrolls back to the step header
  useLayoutEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false;
      return;
    }
    const el = stepRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], {
      duration: reduce ? 1 : 450,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
    const top = topRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 80) window.scrollBy({ top: top - 96, behavior: reduce ? "auto" : "smooth" });
    el.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus({ preventScroll: true });
  }, [step]);

  const e1 = tried1 ? emailError(email) : undefined;
  const rules = passwordRules(d.password, email);
  const errors2: Partial<Record<keyof Details, string>> = {};
  if (tried2) {
    if (!d.password) errors2.password = "Please create a password.";
    else if (rules.some((r) => !r.ok)) errors2.password = "Your password doesn't meet all the requirements below.";
    if (!d.title) errors2.title = "Please select a title.";
    if (!d.first.trim()) errors2.first = "Please enter your first name.";
    if (!d.last.trim()) errors2.last = "Please enter your last name.";
    if (!d.nationality) errors2.nationality = "Please select your nationality.";
    if (!d.news) errors2.news = "Please choose one option.";
    if (!d.tailor) errors2.tailor = "Please choose one option.";
  }

  const submit1 = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried1(true);
    if (emailError(email)) {
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    setStep(2);
  };

  const submit2 = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried2(true);
    const ok =
      d.password &&
      rules.every((r) => r.ok) &&
      d.title &&
      d.first.trim() &&
      d.last.trim() &&
      d.nationality &&
      d.news &&
      d.tailor;
    if (!ok) {
      // focus the first field with a problem (after the error renders)
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    register({
      email: email.trim(),
      title: d.title,
      first: d.first.trim(),
      last: d.last.trim(),
      nationality: d.nationality,
      news: d.news,
      tailor: d.tailor,
    });
    router.push("/account");
  };

  const set = <K extends keyof Details>(k: K, v: Details[K]) => setD((x) => ({ ...x, [k]: v }));

  return (
    <main className="bg-white text-[#262626]">
      <div className="lg:flex">
        {/* ---------- form column ---------- */}
        <section className="bg-[#fafafa] px-4 pb-10 pt-[38px] sm:px-8 lg:w-[58.33%] lg:px-[100px] lg:pb-[95px] lg:pt-[72px]">
          <div ref={topRef} className="mx-auto max-w-[492px] lg:mx-0">
            {/* step header + progress rule */}
            <div className="flex items-end justify-between gap-4 pb-[18px]">
              <p className="text-[12px] font-normal uppercase leading-[14px] tracking-[3px]">
                {step === 1 ? "1/2 Enter your e-mail" : "2/2 Enter your details"}
              </p>
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center gap-1 text-[12px] lowercase leading-[14px] tracking-[1.5px] transition-opacity hover:opacity-60"
                >
                  go back
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
              )}
            </div>
            <div className="relative h-px bg-[#e5e5e5]" aria-hidden>
              <span
                className="absolute -top-px left-0 h-[3px] bg-[#262626] transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: step === 1 ? "50%" : "100%" }}
              />
            </div>

            <div ref={stepRef}>
              {step === 1 ? (
                <form noValidate onSubmit={submit1} className="mt-14">
                  <Field label="E-mail" error={e1}>
                    {(p) => (
                      <input
                        {...p}
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputCls}
                      />
                    )}
                  </Field>
                  <div className="mt-[6px] flex flex-col items-stretch gap-6 sm:items-end">
                    <PrimaryBtn type="submit" className="sm:min-w-[176px]">Continue</PrimaryBtn>
                    <p className="text-center text-[13px] tracking-[0.5px] text-[#6f6f6f] sm:text-right">
                      Already registered?{" "}
                      <button
                        type="button"
                        onClick={() => openPanel("account")}
                        className="text-[#262626] underline underline-offset-4"
                      >
                        Log in
                      </button>
                    </p>
                  </div>
                </form>
              ) : (
                <form noValidate onSubmit={submit2} className="mt-12">
                  <p className="flex items-center justify-end gap-2 text-[14px] tracking-[0.5px] text-[#6f6f6f]">
                    email entered:
                    <span className="max-w-[60%] truncate font-medium text-[#262626]">{email.trim()}</span>
                    <button type="button" onClick={() => setStep(1)} aria-label="Change e-mail" className="text-[#262626]">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
                        <path d="M11 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6" />
                        <path d="M17.5 3.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z" />
                      </svg>
                    </button>
                  </p>

                  <h1 className="mt-6 text-[30px] font-light leading-9 sm:text-[36px] sm:leading-[42px]">Complete registration</h1>
                  <p className="mb-10 mt-6 text-[14px] leading-5 tracking-[0.5px]">Fields marked with an asterisk (*) are required</p>

                  <Field label="Create password" error={errors2.password}>
                    {(p) => <PasswordInput {...p} value={d.password} onChange={(v) => set("password", v)} />}
                  </Field>
                  <ul className="-mt-2 mb-2 grid gap-1.5 pl-3 sm:grid-cols-2 sm:gap-x-4" aria-label="Password requirements">
                    {rules.map((r) => (
                      <li
                        key={r.label}
                        className={cn(
                          "flex items-center gap-2 text-[12px] leading-4 tracking-[0.5px] transition-colors duration-200",
                          r.ok ? "text-[#2f5d3a]" : tried2 && d.password ? "text-[#922222]" : "text-[#6f6f6f]",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-200",
                            r.ok ? "border-[#2f5d3a]! bg-[#2f5d3a] text-white" : "border-current!",
                          )}
                        >
                          {r.ok && (
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M5 12.5l4.5 4.5L19 7.5" />
                            </svg>
                          )}
                        </span>
                        {r.label}
                        <span className="sr-only">{r.ok ? "(done)" : "(missing)"}</span>
                      </li>
                    ))}
                  </ul>

                  <h2 className="mb-4 mt-10 text-[16px] font-normal uppercase leading-[18px] tracking-[4px]">Personal information</h2>
                  <Field label="Title" error={errors2.title}>
                    {(p) => (
                      <Select {...p} value={d.title} onChange={(v) => set("title", v)} options={TITLES} />
                    )}
                  </Field>
                  <Field label="First name" error={errors2.first}>
                    {(p) => (
                      <input
                        {...p}
                        name="given-name"
                        autoComplete="given-name"
                        value={d.first}
                        onChange={(e) => set("first", e.target.value)}
                        className={inputCls}
                      />
                    )}
                  </Field>
                  <Field label="Last name" error={errors2.last}>
                    {(p) => (
                      <input
                        {...p}
                        name="family-name"
                        autoComplete="family-name"
                        value={d.last}
                        onChange={(e) => set("last", e.target.value)}
                        className={inputCls}
                      />
                    )}
                  </Field>
                  <Field label="Nationality" error={errors2.nationality}>
                    {(p) => (
                      <Select {...p} value={d.nationality} onChange={(v) => set("nationality", v)} options={NATIONALITIES} />
                    )}
                  </Field>

                  <fieldset className="mt-10">
                    <legend className="mb-4 text-[14px] leading-4 tracking-[1px] text-[#6f6f6f]">
                      I have read and understood the{" "}
                      <a href="#" className="underline underline-offset-2">
                        Privacy Policy
                      </a>
                      , and:
                    </legend>
                    <Consent
                      name="news"
                      value={d.news}
                      onChange={(v) => set("news", v)}
                      error={errors2.news}
                      text="to receiving news about new arrivals, events and offers by e-mail, SMS or WhatsApp, in line with my preferences."
                    />
                    <Consent
                      name="tailor"
                      value={d.tailor}
                      onChange={(v) => set("tailor", v)}
                      error={errors2.tailor}
                      text="to my purchases and preferences being used to tailor the pieces and services suggested to me."
                    />
                  </fieldset>

                  <div className="mt-6 flex flex-col sm:items-end">
                    <PrimaryBtn type="submit" className="sm:min-w-[176px]">Create account</PrimaryBtn>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* ---------- side column ---------- */}
        <aside className="bg-[#f3f3f3] px-4 pb-12 pt-6 sm:px-8 lg:w-[41.67%] lg:pb-[91px] lg:pl-[83px] lg:pr-[88px] lg:pt-[68px]">
          <div className="mx-auto max-w-[492px] lg:mx-0 lg:max-w-[340px]">
            <Advantages />
            <HelpBlock className="mt-12" />
          </div>
        </aside>
      </div>
    </main>
  );
}

/* ---------- side column pieces ---------- */

function Advantages() {
  // null = follow the breakpoint (open from lg, closed on phones) until toggled
  const [open, setOpen] = useState<boolean | null>(null);
  const shown = open === null ? "grid-rows-[0fr] lg:grid-rows-[1fr]" : open ? "grid-rows-[1fr]" : "grid-rows-[0fr]";
  return (
    <div className="border-b border-[#e5e5e5]!">
      <button
        type="button"
        aria-controls="register-advantages"
        aria-expanded={open ?? undefined}
        onClick={() => {
          const isOpen = open ?? window.matchMedia("(min-width: 1024px)").matches;
          setOpen(!isOpen);
        }}
        className="flex w-full items-start justify-between gap-4 py-2 text-left"
      >
        <h2 className="text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px]">
          Discover the advantages of creating an account
        </h2>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          className={cn(
            "mt-0.5 shrink-0 transition-transform duration-300",
            open === null ? "lg:rotate-180" : open && "rotate-180",
          )}
        >
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>
      <div id="register-advantages" className={cn("grid transition-[grid-template-rows] duration-[400ms] ease-in-out", shown)}>
        <ul className="overflow-hidden">
          {ADVANTAGES.map((a, i) => (
            <li
              key={a}
              className={cn("text-[14px] font-light leading-[17px] tracking-[0.6px]", i === 0 ? "mt-4" : "mt-[17px]", i === ADVANTAGES.length - 1 && "mb-[17px]")}
            >
              {a}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
