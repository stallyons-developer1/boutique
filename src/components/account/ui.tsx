"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CONTACT, CONTACT_HOURS } from "@/lib/contact";

/**
 * Form pieces shared by the account pages (/register, /login, /account):
 * labelled fields with the error in the gap below, select, password with an
 * eye toggle, agree / do-not-agree choices, a square checkbox, the buttons and
 * the client-service links.
 */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const TITLES = ["Ms.", "Mrs.", "Miss", "Mr.", "Mx.", "Prefer not to say"];
export const NATIONALITIES = [
  "Pakistan",
  "United Arab Emirates",
  "Saudi Arabia",
  "Qatar",
  "United Kingdom",
  "United States",
  "Canada",
  "Australia",
  "Other",
];
export const LANGUAGES = ["English", "Urdu", "Arabic"];

export function emailError(v: string) {
  if (!v.trim()) return "Please enter your e-mail address.";
  if (!EMAIL_RE.test(v.trim())) return "Please enter a valid e-mail address.";
}

/* ---------- buttons & links ---------- */

export const primaryCls =
  "inline-flex min-h-12 items-center justify-center border border-[#262626]! bg-[#262626] px-[33px] py-[11px] text-[16px] font-light uppercase leading-6 tracking-[4px] text-white transition-[background-color,color,opacity] duration-150 ease-in-out hover:bg-white hover:text-[#262626] disabled:pointer-events-none disabled:opacity-20";

/** underlined text button (EDIT) */
export const tertiaryCls =
  "inline-block border-b border-[#262626]! px-[5px] py-[7px] text-[16px] font-light uppercase leading-6 tracking-[3.5px] text-[#262626] transition-opacity duration-150 hover:opacity-60";

/** small lowercase underlined button (logout, change password) */
export const tertiarySmCls =
  "inline-block border-b border-[#262626]! px-[5px] py-[7px] text-[12px] font-normal lowercase leading-4 tracking-[0.86px] text-[#262626] transition-opacity duration-150 hover:opacity-60";

export function PrimaryBtn({
  children,
  type = "button",
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cn(primaryCls, className)}>
      {children}
    </button>
  );
}

/* ---------- fields ---------- */

/** input box without its border / text colours (add them yourself) */
export const inputShell =
  "h-[54px] w-full rounded-none border bg-white px-3 py-[14px] text-[16px] font-normal leading-6 tracking-[0.6px] outline-none transition-colors duration-200 aria-invalid:border-[#922222]!";
export const inputCls = `${inputShell} border-[#262626]! text-[#262626]`;

export type FieldProps = {
  id: string;
  required: boolean;
  "aria-required"?: true;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

/**
 * Label (14px, 12px inset) + control + error under it. The control gets its
 * id / aria wiring through the render prop; the error sits in the 29px gap below.
 */
export function Field({
  label,
  error,
  optional,
  children,
}: {
  label: string;
  error?: string;
  optional?: boolean;
  children: (p: FieldProps) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="relative pb-[29px]">
      <label htmlFor={id} className="block pb-1 pl-3 text-[14px] font-normal leading-[21px] tracking-[1px]">
        {label} {!optional && <span aria-hidden>*</span>}
      </label>
      {children({
        id,
        required: !optional,
        "aria-required": optional ? undefined : true,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? `${id}-err` : undefined,
      })}
      {error && (
        <p id={`${id}-err`} role="alert" className="absolute bottom-[9px] left-0 pl-3 text-[12px] leading-[14px] tracking-[0.5px] text-[#922222]">
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordInput({
  value,
  onChange,
  autoComplete = "new-password",
  ...p
}: FieldProps & { value: string; onChange: (v: string) => void; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        {...p}
        type={show ? "text" : "password"}
        name={autoComplete}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, "pr-12")}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute right-0 top-0 grid h-[54px] w-12 place-items-center"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
          <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.2" />
          {show && <path d="M4 20L20 4" strokeLinecap="round" />}
        </svg>
      </button>
    </div>
  );
}

export function Select({
  value,
  onChange,
  options,
  ...p
}: FieldProps & { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div className="relative">
      <select
        {...p}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputShell, "cursor-pointer appearance-none border-[#262626]! pr-10", value ? "text-[#262626]" : "text-[#262626]/80")}
      >
        <option value="" disabled>
          Select…
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <svg
        aria-hidden
        width="14"
        height="14"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#262626]"
        fill="currentColor"
      >
        <path d="M3 7h18l-9 11z" />
      </svg>
    </div>
  );
}

export type Choice = "" | "yes" | "no";

/** "I agree / I do not agree" pair with its text under it */
export function Consent({
  name,
  value,
  onChange,
  text,
  error,
}: {
  name: string;
  value: Choice;
  onChange: (v: "yes" | "no") => void;
  text: string;
  error?: string;
}) {
  const id = useId();
  return (
    <div className="mb-6" role="radiogroup" aria-labelledby={`${id}-text`} aria-invalid={error ? true : undefined}>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {(["yes", "no"] as const).map((v) => (
          <label key={v} className="relative flex cursor-pointer items-center gap-2 text-[14px] uppercase leading-[22px] tracking-[1px]">
            <input
              type="radio"
              name={name}
              value={v}
              checked={value === v}
              onChange={() => onChange(v)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "grid size-5 place-items-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#262626]/30",
                error ? "border-[#922222]!" : "border-[#262626]!",
              )}
            >
              <span className={cn("size-2.5 rounded-full bg-[#262626] transition-transform duration-200", value === v ? "scale-100" : "scale-0")} />
            </span>
            {v === "yes" ? "I agree" : "I do not agree"}
          </label>
        ))}
      </div>
      <p id={`${id}-text`} className="mt-4 text-[12px] font-light leading-[15px] tracking-[1.2px]">
        {text}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-[12px] leading-[14px] tracking-[0.5px] text-[#922222]">
          {error}
        </p>
      )}
    </div>
  );
}

/** square checkbox: 20px frame, 12px fill when ticked */
export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="relative inline-flex cursor-pointer items-center gap-2 text-[15px] leading-[26px] tracking-[1px]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="grid size-5 shrink-0 place-items-center border border-[#262626]! peer-focus-visible:ring-2 peer-focus-visible:ring-[#262626]/30"
      >
        <span className={cn("size-3 bg-[#262626] transition-transform duration-200", checked ? "scale-100" : "scale-0")} />
      </span>
      {children}
    </label>
  );
}

/** quiet status line under a form (saved, not available yet…) */
export function Status({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p role="status" className="mb-4 border border-[#e5e5e5]! bg-white px-4 py-3 text-[13px] leading-5 tracking-[0.4px]">
      {text}
    </p>
  );
}

/* ---------- client service ---------- */

export function HelpBlock({ className }: { className?: string }) {
  return (
    <div className={className}>
      <h2 className="mb-6 text-[16px] font-normal uppercase leading-[18px] tracking-[4px]">May we help you?</h2>
      <p className="mb-5 text-[16px] font-light leading-[25px] tracking-[0.6px]">
        Contact our client service and we will be happy to help you.
        <br />
        <br />
        {CONTACT_HOURS}
      </p>
      <ContactLinks />
    </div>
  );
}

export function ContactLinks() {
  const links = [
    { label: "WhatsApp", href: CONTACT.whatsapp ? `https://wa.me/${CONTACT.whatsapp}` : undefined, icon: "M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z" },
    { label: "Call us", href: CONTACT.phone ? `tel:${CONTACT.phone}` : undefined, icon: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" },
    { label: "Contact us by e-mail", href: CONTACT.email ? `mailto:${CONTACT.email}` : undefined, icon: "M3 6h18v12H3zM3.5 6.5l8.5 6.5 8.5-6.5" },
  ];
  return (
    <ul>
      {links.map((l) => (
        <li key={l.label}>
          <a
            href={l.href}
            target={l.href?.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer"
            className="mb-[10px] flex items-center gap-2"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
              <path d={l.icon} />
            </svg>
            <span className="text-[14px] font-light leading-[17px] tracking-[0.6px] underline underline-offset-2">{l.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Chevron({ open, className }: { open: boolean; className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      aria-hidden
      className={cn("shrink-0 transition-transform duration-300", open && "rotate-180", className)}
    >
      <path d="M4 8.5l8 8 8-8" />
    </svg>
  );
}
