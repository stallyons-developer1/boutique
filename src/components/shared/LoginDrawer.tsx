"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { useShop } from "@/lib/shopStore";

/**
 * Log in drawer, opened from the person icon in the header (it shares the
 * header's one-open-panel slot, so it closes the menu / wishlist / bag).
 *
 * Modelled on the reference: a white panel slides in from the right over a
 * black/48 overlay (full width on phones and tablets, 45% from 992px, 35% from
 * 1280px; 40px padding). Enter is a ~520ms decelerating slide while the overlay
 * fades in over ~210ms; leaving is a quick ~120ms accelerate. Esc, the ✕ or a
 * click on the overlay closes it, and the page behind can't scroll.
 *
 * Three views share the panel: Log in, Forgotten password and Create an
 * account. Fields are checked on submit only, then again on every change (the
 * reference's behaviour): empty → "Please enter…", bad e-mail → "Please enter
 * a valid…"; the input border and message turn #922222. There is no account
 * backend yet, so a form that passes the checks says so instead of pretending
 * to sign in. Closing the drawer resets it to Log in.
 */

const ENTER = { duration: 520, easing: "cubic-bezier(0.25, 0.25, 0.15, 1)", fill: "both" as const };
const FADE_IN = { duration: 210, easing: "cubic-bezier(0, 0.35, 0.35, 1)", fill: "both" as const };
const LEAVE = { duration: 120, easing: "cubic-bezier(0.55, 0, 0.25, 0.6)", fill: "both" as const };
const FADE_OUT = { duration: 120, easing: "ease-in", fill: "both" as const };

const NOT_YET = "Online accounts are coming soon. Until then you can shop and check out as a guest.";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type View = "login" | "forgot" | "register";

export default function LoginDrawer() {
  const open = useShop((s) => s.panel === "account");
  const closePanel = useShop((s) => s.closePanel);

  // stay mounted through the leave animation
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!mounted || !panel || !overlay) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open) {
      returnRef.current = document.activeElement as HTMLElement | null;
      panel.animate([{ transform: "translateX(100%)" }, { transform: "translateX(0)" }], reduce ? { ...ENTER, duration: 1 } : ENTER);
      overlay.animate([{ opacity: 0 }, { opacity: 1 }], reduce ? { ...FADE_IN, duration: 1 } : FADE_IN);
      panel.focus({ preventScroll: true });
    } else {
      overlay.animate([{ opacity: 1 }, { opacity: 0 }], FADE_OUT);
      const out = panel.animate([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], LEAVE);
      out.onfinish = () => {
        setMounted(false);
        returnRef.current?.focus({ preventScroll: true });
      };
    }
  }, [open, mounted]);

  // lock the page (keeping the scrollbar's width so nothing shifts) + Esc
  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    const prev = { overflow: root.style.overflow, pad: document.body.style.paddingRight };
    root.style.overflow = "hidden";
    if (gap) document.body.style.paddingRight = `${gap}px`;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePanel("account");
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev.overflow;
      document.body.style.paddingRight = prev.pad;
      window.removeEventListener("keydown", onKey);
    };
  }, [mounted, closePanel]);

  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-labelledby="account-title">
      <div ref={overlayRef} className="absolute inset-0 bg-black/48" onClick={() => closePanel("account")} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto overscroll-contain bg-white p-10 font-light text-[#1a202c] shadow-[0_10px_15px_-3px_rgba(0,0,0,0.1),0_4px_6px_-2px_rgba(0,0,0,0.05)] outline-none min-[62rem]:w-[45%] xl:w-[35%]"
      >
        <AccountViews onClose={() => closePanel("account")} />
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */

function AccountViews({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<View>("login");
  const title = view === "login" ? "Log in" : view === "forgot" ? "Modify password" : "Create an account";

  return (
    <>
      <header className="flex shrink-0 items-center justify-between pb-16">
        <div className="flex items-center gap-2">
          <span className="mr-4 flex h-[30px] w-4 items-center text-[#262626]">
            <UserIcon size={16} />
          </span>
          <p id="account-title" className="text-[16px] font-normal uppercase leading-5 tracking-[4px] text-[#262626]">
            {title}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-[22px] place-items-center text-[#262626] outline-none focus-visible:ring-1 focus-visible:ring-[#262626]"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      </header>

      {/* keyed so each view starts with empty fields */}
      {view === "login" && <LoginForm key="login" onForgot={() => setView("forgot")} />}
      {view === "forgot" && <ForgotForm key="forgot" />}
      {view === "register" && <RegisterForm key="register" />}

      <section className="flex flex-col gap-2 pt-14">
        {view === "register" ? (
          <>
            <p className="text-[16px] font-normal uppercase leading-5 tracking-[4px]">Already a client?</p>
            <p className="pb-8 pt-4 text-[16px] font-light leading-5 tracking-[0.6px]">
              Log in to find your saved pieces and your orders in one place.
            </p>
            <PrimaryBtn onClick={() => setView("login")}>Log in</PrimaryBtn>
          </>
        ) : (
          <>
            <p className="text-[16px] font-normal uppercase leading-5 tracking-[4px]">Create an account</p>
            <p className="pb-8 pt-4 text-[16px] font-light leading-5 tracking-[0.6px]">
              Keep your wishlist on every device, follow your orders and check out faster.
            </p>
            <PrimaryBtn onClick={() => setView("register")}>Register</PrimaryBtn>
          </>
        )}
      </section>
    </>
  );
}

/* ---------- the three forms ---------- */

type Errors<K extends string> = Partial<Record<K, string>>;

/**
 * Submit-first validation: nothing is flagged until the first submit, then the
 * messages follow every keystroke.
 */
function useChecked<K extends string>(values: Record<K, string>, rules: (v: Record<K, string>) => Errors<K>) {
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState("");
  const errors: Errors<K> = submitted ? rules(values) : {};
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    const errs = rules(values);
    const first = Object.keys(errs)[0];
    if (first) {
      setNotice("");
      e.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setNotice(NOT_YET);
  };
  return { errors, notice, submit };
}

function emailError(v: string) {
  if (!v.trim()) return "Please enter your e-mail address.";
  if (!EMAIL_RE.test(v.trim())) return "Please enter a valid e-mail address.";
}

function LoginForm({ onForgot }: { onForgot: () => void }) {
  const [v, setV] = useState({ email: "", password: "" });
  const { errors, notice, submit } = useChecked(v, (x) => {
    const e: Errors<"email" | "password"> = {};
    const em = emailError(x.email);
    if (em) e.email = em;
    if (!x.password) e.password = "Please enter your password.";
    return e;
  });
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-2 border-b border-[#e5e5e5]! pb-14">
      <Field
        name="email"
        type="email"
        label="E-mail"
        autoComplete="email"
        value={v.email}
        onChange={(email) => setV({ ...v, email })}
        error={errors.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        value={v.password}
        onChange={(password) => setV({ ...v, password })}
        error={errors.password}
      />
      <div className="mb-8 flex items-center">
        <button
          type="button"
          onClick={onForgot}
          className="inline-flex border-b border-[#262626]! px-[5px] py-[7px] text-[12px] font-normal lowercase leading-3 tracking-[1px] text-[#262626] transition-opacity duration-150 hover:opacity-70"
        >
          Forgotten password?
        </button>
      </div>
      <Notice text={notice} />
      <PrimaryBtn type="submit">Login</PrimaryBtn>
    </form>
  );
}

function ForgotForm() {
  const [v, setV] = useState({ email: "" });
  const { errors, notice, submit } = useChecked(v, (x) => {
    const em = emailError(x.email);
    return em ? { email: em } : {};
  });
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-2 border-b border-[#e5e5e5]! pb-14">
      <p className="mb-7 text-[16px] font-normal leading-5 tracking-[0.8px]">
        Type the e-mail you signed up with and we will send you a link to choose a new password.
      </p>
      <Field
        name="email"
        type="email"
        label="E-mail"
        autoComplete="email"
        value={v.email}
        onChange={(email) => setV({ email })}
        error={errors.email}
      />
      <Notice text={notice} />
      <PrimaryBtn type="submit" className="self-end md:w-1/2">
        Confirm
      </PrimaryBtn>
    </form>
  );
}

function RegisterForm() {
  const [v, setV] = useState({ name: "", email: "", password: "" });
  const { errors, notice, submit } = useChecked(v, (x) => {
    const e: Errors<"name" | "email" | "password"> = {};
    if (!x.name.trim()) e.name = "Please enter your name.";
    const em = emailError(x.email);
    if (em) e.email = em;
    if (!x.password) e.password = "Please choose a password.";
    else if (x.password.length < 8) e.password = "Use at least 8 characters.";
    return e;
  });
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-2 border-b border-[#e5e5e5]! pb-14">
      <Field
        name="name"
        type="text"
        label="Full name"
        autoComplete="name"
        value={v.name}
        onChange={(name) => setV({ ...v, name })}
        error={errors.name}
      />
      <Field
        name="email"
        type="email"
        label="E-mail"
        autoComplete="email"
        value={v.email}
        onChange={(email) => setV({ ...v, email })}
        error={errors.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        value={v.password}
        onChange={(password) => setV({ ...v, password })}
        error={errors.password}
        hint="At least 8 characters"
      />
      <Notice text={notice} />
      <PrimaryBtn type="submit">Create account</PrimaryBtn>
    </form>
  );
}

/* ---------- fields ---------- */

const inputCls =
  "mb-6 h-[54px] w-full rounded-none border border-[#262626]! bg-white px-3 py-[14px] text-[16px] font-normal leading-6 text-[#262626] outline-none transition-colors duration-200 aria-invalid:border-[#922222]!";

function Field({
  name,
  type,
  label,
  value,
  onChange,
  error,
  autoComplete,
  hint,
  inputClassName,
  trailing,
}: {
  name: string;
  type: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete?: string;
  hint?: string;
  inputClassName?: string;
  trailing?: ReactNode;
}) {
  const id = `account-${name}`;
  const msg = error ?? hint;
  return (
    <div className="relative pb-1">
      <label htmlFor={id} className="block pb-1 pl-3 text-[14px] font-normal leading-[17px] tracking-[1px] text-[#262626]">
        {label}
        <span aria-hidden>*</span>
      </label>
      <div className="relative flex">
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          autoComplete={autoComplete}
          required
          aria-required
          aria-invalid={error ? true : undefined}
          aria-describedby={msg ? `${id}-msg` : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputCls, inputClassName)}
        />
        {trailing}
        {msg && (
          <div
            id={`${id}-msg`}
            role={error ? "alert" : undefined}
            className={cn(
              "absolute left-0 top-[62px] pl-3 text-[12px] font-light leading-[14px] tracking-[0.5px]",
              error ? "text-[#922222]" : "text-[#6f6f6f]",
            )}
          >
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}

function PasswordField(props: Omit<Parameters<typeof Field>[0], "type" | "trailing" | "inputClassName">) {
  const [show, setShow] = useState(false);
  return (
    <Field
      {...props}
      type={show ? "text" : "password"}
      inputClassName="pr-10"
      trailing={
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="absolute right-0 top-0 flex h-[54px] w-9 items-center justify-center pr-3 text-[#1a202c]"
        >
          {show ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}

function Notice({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p role="status" className="-mt-2 mb-4 text-[12px] font-light leading-4 tracking-[0.5px] text-[#922222]">
      {text}
    </p>
  );
}

function PrimaryBtn({
  children,
  className,
  type = "button",
  onClick,
}: {
  children: ReactNode;
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={cn(
        "flex h-12 w-full items-center justify-center px-3 text-[14px] font-light uppercase leading-[14px] tracking-[1px] text-white transition-[background-color,color] duration-150 ease-in-out hover:bg-[#e5e5e5] hover:text-[#262626] bg-[#262626]",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ---------- icons ---------- */

function UserIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c.8-3.6 3.9-5.8 7.5-5.8s6.7 2.2 7.5 5.8z" strokeLinejoin="round" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3.2" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3.2" />
      <path d="M4 20L20 4" strokeLinecap="round" />
    </svg>
  );
}
