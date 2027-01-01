"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAccount } from "@/lib/accountStore";
import { Field, PasswordInput, PrimaryBtn, Status, emailError, inputCls } from "./ui";

/**
 * /login — where the account pages send you when nobody is signed in.
 * Modelled on the reference: two halves. Left, on white, a centred "Log in"
 * (54px extra-light; a small spaced "LOG IN" on phones) over a narrow form:
 * e-mail, password with an eye, "Forgotten password?", LOGIN. Right, a picture
 * with "Create an account", a line of copy and a white REGISTER button; on
 * phones the picture becomes a band under the form with only the button.
 * "Forgotten password?" swaps the form for the e-mail-a-link form in place.
 * Signing in opens /account.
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
    // both halves start at the very top, behind the fixed header (cancelling
    // its spacer and the page's top padding); the form half pads itself clear.
    // Together they fill the screen: the picture takes whatever height is left
    <main className="-mt-32 flex min-h-svh flex-col bg-white text-[#262626] lg:min-h-[max(100svh,818px)] lg:flex-row lg:items-stretch">
      {/* ---------- form half ---------- */}
      <section className="flex items-center justify-center pb-4 pt-40 lg:w-1/2 lg:pb-8 lg:pt-32">
        <div ref={viewRef} className="w-full">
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

      {/* ---------- picture half ---------- */}
      <section className="relative flex min-h-[264px] flex-1 items-center justify-center overflow-hidden bg-[#2c2a27] px-4 sm:min-h-[340px] lg:w-1/2 lg:flex-none">
        <Image src="/hero/04.jpeg" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_25%]" />
        <div className="absolute inset-0 bg-black/30" aria-hidden />
        <div className="relative z-[2] w-full max-w-[422px] py-8 text-center text-white">
          <div className="hidden lg:block">
            <h2 className="text-[54px] font-extralight leading-[81px] tracking-[2px]">Create an account</h2>
            <p className="my-[82px] text-[20px] font-light leading-8 tracking-[0.8px]">
              Save your favourite pieces, follow every order and enjoy services made around you.
            </p>
          </div>
          <Link
            href="/register"
            className="flex h-[54px] w-full items-center justify-center bg-white px-[30px] text-[16px] font-light uppercase leading-6 tracking-[4px] text-[#262626] transition-colors duration-150 ease-in hover:bg-[#262626] hover:text-white"
          >
            Register
          </Link>
        </div>
      </section>
    </main>
  );
}

/** the narrow, centred column both forms sit in (295px at desktop widths) */
const column = "mx-auto px-4 lg:max-w-[calc(295px+2*16px)] xl:max-w-[331px]";

function Title({ children }: { children: string }) {
  return (
    <h1 className="text-center text-[16px] font-normal uppercase leading-[18.5px] tracking-[4px] lg:text-[54px] lg:font-extralight lg:normal-case lg:leading-[54px] lg:tracking-[1.2px]">
      {children}
    </h1>
  );
}

const smallLink =
  "border-b border-[#262626]! text-[12px] font-normal leading-[14px] tracking-[0.86px] text-[#262626] transition-opacity duration-150 hover:opacity-60";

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
    <>
      <Title>Log in</Title>
      <form noValidate onSubmit={submit} className={cn(column, "mt-4 lg:mt-[58px]")}>
        <Field label="Enter e-mail" error={eErr}>
          {(p) => (
            <input {...p} type="email" name="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
          )}
        </Field>
        <Field label="Enter your password" error={pErr}>
          {(p) => <PasswordInput {...p} autoComplete="current-password" value={password} onChange={setPassword} />}
        </Field>
        <div className="mb-[26px]">
          <button type="button" onClick={onForgot} className={smallLink}>
            Forgotten password?
          </button>
        </div>
        <PrimaryBtn type="submit" className="h-[54px] w-full">
          Login
        </PrimaryBtn>
      </form>
    </>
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
    <>
      <Title>New password</Title>
      <form noValidate onSubmit={submit} className={cn(column, "mt-4 lg:mt-[58px]")}>
        <p className="mb-8 text-[16px] font-light leading-6 tracking-[0.6px]">
          Type the e-mail you registered with and we will send you a link to set a new password.
        </p>
        <Field label="Enter e-mail" error={err}>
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
        <PrimaryBtn type="submit" className="h-[54px] w-full">
          Send link
        </PrimaryBtn>
        <div className="mt-6 text-center">
          <button type="button" onClick={onBack} className={smallLink}>
            Back to log in
          </button>
        </div>
      </form>
    </>
  );
}
