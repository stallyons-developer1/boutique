"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAccount } from "@/lib/accountStore";
import { Field, HelpBlock, PasswordInput, PrimaryBtn, Status, emailError, inputCls, primaryCls, tertiarySmCls } from "./ui";

/**
 * /login — where the account pages send you when nobody is signed in. Same
 * two-column frame as /register: the log in form (or "forgotten password") on
 * #fafafa, and "New client?" + client service on #f3f3f3. Signing in opens
 * /account.
 */
export default function LoginPage() {
  const router = useRouter();
  const hydrated = useAccount((s) => s.hydrated);
  const signedIn = useAccount((s) => s.signedIn);
  const signIn = useAccount((s) => s.signIn);
  const [view, setView] = useState<"login" | "forgot">("login");
  const viewRef = useRef<HTMLDivElement>(null);
  const firstPaint = useRef(true);

  // already signed in → straight to the account
  useEffect(() => {
    if (hydrated && signedIn) router.replace("/account");
  }, [hydrated, signedIn, router]);

  useLayoutEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false;
      return;
    }
    const el = viewRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], {
      duration: reduce ? 1 : 420,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
    el.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  }, [view]);

  return (
    <main className="bg-white text-[#262626]">
      <div className="lg:flex">
        <section className="bg-[#fafafa] px-4 pb-12 pt-[38px] sm:px-8 lg:w-[58.33%] lg:px-[100px] lg:pb-[95px] lg:pt-[72px]">
          <div ref={viewRef} className="mx-auto max-w-[492px] lg:mx-0">
            {view === "login" ? (
              <LoginForm
                onForgot={() => setView("forgot")}
                onValid={(email) => {
                  signIn(email);
                  router.push("/account");
                }}
              />
            ) : (
              <ForgotForm onBack={() => setView("login")} />
            )}
          </div>
        </section>

        <aside className="bg-[#f3f3f3] px-4 pb-12 pt-10 sm:px-8 lg:w-[41.67%] lg:pb-[91px] lg:pl-[83px] lg:pr-[88px] lg:pt-[72px]">
          <div className="mx-auto max-w-[492px] lg:mx-0 lg:max-w-[340px]">
            <h2 className="mb-4 text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px]">New client?</h2>
            <p className="mb-8 text-[16px] font-light leading-[25px] tracking-[0.6px]">
              Create an account to keep your wishlist on every device, follow your orders and check out faster.
            </p>
            <Link href="/register" className={cn(primaryCls, "w-full")}>
              Register
            </Link>
            <div className="my-12 h-px bg-[#e0e0e0]" aria-hidden />
            <HelpBlock />
          </div>
        </aside>
      </div>
    </main>
  );
}

function Heading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <>
      <p className="border-b border-[#e5e5e5]! pb-[18px] text-[12px] uppercase leading-[14px] tracking-[3px]">{kicker}</p>
      <h1 className="mb-10 mt-12 text-[30px] font-light leading-9 sm:text-[36px] sm:leading-[42px]">{title}</h1>
    </>
  );
}

function LoginForm({ onForgot, onValid }: { onForgot: () => void; onValid: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const eErr = tried ? emailError(email) : undefined;
  const pErr = tried && !password ? "Please enter your password." : undefined;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (emailError(email) || !password) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    onValid(email.trim());
  };

  return (
    <form noValidate onSubmit={submit}>
      <Heading kicker="Already registered?" title="Log in to your account" />
      <Field label="E-mail" error={eErr}>
        {(p) => (
          <input {...p} type="email" name="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        )}
      </Field>
      <Field label="Password" error={pErr}>
        {(p) => <PasswordInput {...p} autoComplete="current-password" value={password} onChange={setPassword} />}
      </Field>
      <div className="-mt-3 mb-8">
        <button type="button" onClick={onForgot} className={tertiarySmCls}>
          forgotten password?
        </button>
      </div>
      <div className="flex flex-col sm:items-end">
        <PrimaryBtn type="submit" className="sm:min-w-[176px]">
          Log in
        </PrimaryBtn>
      </div>
    </form>
  );
}

function ForgotForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState("");
  const err = tried ? emailError(email) : undefined;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (emailError(email)) {
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    setStatus("Password reset by e-mail will be available once online accounts launch.");
  };

  return (
    <form noValidate onSubmit={submit}>
      <div className="flex items-end justify-between gap-4 border-b border-[#e5e5e5]! pb-[18px]">
        <p className="text-[12px] uppercase leading-[14px] tracking-[3px]">Forgotten password</p>
        <button type="button" onClick={onBack} className="flex items-center gap-1 text-[12px] lowercase leading-[14px] tracking-[1.5px] hover:opacity-60">
          go back
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      </div>
      <h1 className="mb-6 mt-12 text-[30px] font-light leading-9 sm:text-[36px] sm:leading-[42px]">Choose a new password</h1>
      <p className="mb-10 text-[16px] font-light leading-[25px] tracking-[0.6px]">
        Type the e-mail you registered with and we will send you a link to set a new password.
      </p>
      <Field label="E-mail" error={err}>
        {(p) => (
          <input
            {...p}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setStatus("");
            }}
            className={inputCls}
          />
        )}
      </Field>
      <Status text={status} />
      <div className="flex flex-col sm:items-end">
        <PrimaryBtn type="submit" className="sm:min-w-[176px]">
          Send link
        </PrimaryBtn>
      </div>
    </form>
  );
}
