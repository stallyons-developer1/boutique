"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAccount, type Profile } from "@/lib/accountStore";
import {
  Chevron,
  Consent,
  Field,
  LANGUAGES,
  NATIONALITIES,
  PrimaryBtn,
  Select,
  Status,
  TITLES,
  emailError,
  inputCls,
  inputShell,
  tertiarySmCls,
} from "./ui";

/**
 * My Information: Personal details, Change of access credentials, Privacy
 * preferences and Account deactivation. From lg every block is open; on phones
 * each is a heading that opens its block. SAVE CHANGES stays faded until
 * something has changed.
 */
export default function MyInformation() {
  const profile = useAccount((s) => s.profile);
  if (!profile) return null;
  return (
    <div>
      <Block title="Personal details" first>
        <PersonalDetails profile={profile} />
      </Block>
      <Block title="Change of access credentials">
        <Credentials email={profile.email} />
      </Block>
      <Block title="Privacy preferences">
        <Privacy profile={profile} />
      </Block>
      <Block title="Account deactivation" last>
        <Deactivate />
      </Block>
    </div>
  );
}

function Block({ title, first, last, children }: { title: string; first?: boolean; last?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={cn(!last && "border-b border-[#e5e5e5]!", first ? "pb-8 lg:pb-10" : "py-8 lg:py-10")}>
      <h2>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-4 text-left text-[16px] font-normal uppercase leading-[19px] tracking-[4px] lg:pointer-events-none"
        >
          {title}
          <Chevron open={open} className="lg:hidden" />
        </button>
      </h2>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-rows-[1fr]",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className={cn("overflow-hidden lg:overflow-visible", !open && "max-lg:invisible")}>
          <div className="pt-6 lg:pt-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

/* ---------- personal details ---------- */

type Details = Pick<Profile, "title" | "first" | "last" | "nationality" | "language" | "dob" | "phone">;
const pickDetails = (p: Profile): Details => ({
  title: p.title,
  first: p.first,
  last: p.last,
  nationality: p.nationality,
  language: p.language,
  dob: p.dob,
  phone: p.phone,
});

function PersonalDetails({ profile }: { profile: Profile }) {
  const updateProfile = useAccount((s) => s.updateProfile);
  const [d, setD] = useState<Details>(() => pickDetails(profile));
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState("");
  const saved = pickDetails(profile);
  const dirty = (Object.keys(d) as (keyof Details)[]).some((k) => d[k] !== saved[k]);

  const errors: Partial<Record<keyof Details, string>> = {};
  if (tried) {
    if (!d.title) errors.title = "Please select a title.";
    if (!d.first.trim()) errors.first = "Please enter your first name.";
    if (!d.last.trim()) errors.last = "Please enter your last name.";
    if (!d.nationality) errors.nationality = "Please select your nationality.";
    if (!d.language) errors.language = "Please select a language.";
    if (d.phone && !/^\+?[\d\s()-]{7,}$/.test(d.phone.trim())) errors.phone = "Please enter a valid telephone number.";
  }

  const set = <K extends keyof Details>(k: K, v: Details[K]) => {
    setStatus("");
    setD((x) => ({ ...x, [k]: v }));
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    const bad =
      !d.title ||
      !d.first.trim() ||
      !d.last.trim() ||
      !d.nationality ||
      !d.language ||
      (d.phone && !/^\+?[\d\s()-]{7,}$/.test(d.phone.trim()));
    if (bad) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    const clean = { ...d, first: d.first.trim(), last: d.last.trim(), phone: d.phone.trim() };
    updateProfile(clean);
    setD(clean);
    setTried(false);
    setStatus("Your details have been saved.");
  };

  return (
    <form noValidate onSubmit={submit} className="max-w-[422px]">
      <p className="mb-6 text-[14px] font-light leading-[17px] tracking-[0.6px]">Fields marked with an asterisk (*) are required</p>
      <Field label="Title" error={errors.title}>
        {(p) => <Select {...p} value={d.title} onChange={(v) => set("title", v)} options={TITLES} />}
      </Field>
      <Field label="First name" error={errors.first}>
        {(p) => <input {...p} autoComplete="given-name" value={d.first} onChange={(e) => set("first", e.target.value)} className={inputCls} />}
      </Field>
      <Field label="Last name" error={errors.last}>
        {(p) => <input {...p} autoComplete="family-name" value={d.last} onChange={(e) => set("last", e.target.value)} className={inputCls} />}
      </Field>
      <Field label="Nationality" error={errors.nationality}>
        {(p) => <Select {...p} value={d.nationality} onChange={(v) => set("nationality", v)} options={NATIONALITIES} />}
      </Field>
      <Field label="Language" error={errors.language}>
        {(p) => <Select {...p} value={d.language} onChange={(v) => set("language", v)} options={LANGUAGES} />}
      </Field>
      <Field label="Date of birth" optional>
        {(p) => (
          <input
            {...p}
            type="date"
            autoComplete="bday"
            max={new Date().toISOString().slice(0, 10)}
            value={d.dob}
            onChange={(e) => set("dob", e.target.value)}
            className={cn(inputShell, "appearance-none border-[#262626]!", d.dob ? "text-[#262626]" : "text-[#6f6f6f]")}
          />
        )}
      </Field>
      <Field label="Telephone number" optional error={errors.phone}>
        {(p) => (
          <input {...p} type="tel" autoComplete="tel" inputMode="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} />
        )}
      </Field>
      <Status text={status} />
      <PrimaryBtn type="submit" disabled={!dirty} className="w-full sm:w-auto">
        Save changes
      </PrimaryBtn>
    </form>
  );
}

/* ---------- credentials ---------- */

function Credentials({ email }: { email: string }) {
  const updateProfile = useAccount((s) => s.updateProfile);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(email);
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState("");
  const err = tried ? emailError(value) : undefined;

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (emailError(value)) {
      e.currentTarget.querySelector("input")?.focus();
      return;
    }
    updateProfile({ email: value.trim() });
    setEditing(false);
    setTried(false);
    setStatus("Your e-mail has been updated.");
  };

  return (
    <div className="max-w-[422px] lg:max-w-none">
      <form noValidate onSubmit={save} className="max-w-[422px]">
        <Field label="E-mail address" error={err}>
          {(p) => (
            <div className="relative">
              <input
                {...p}
                type="email"
                autoComplete="email"
                inputMode="email"
                readOnly={!editing}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={cn(inputShell, "pr-12", editing ? "border-[#262626]! text-[#262626]" : "border-[#e5e5e5]! text-[#56575b]")}
              />
              {!editing && (
                <button
                  type="button"
                  onClick={(e) => {
                    setEditing(true);
                    setStatus("");
                    const input = e.currentTarget.previousElementSibling as HTMLInputElement | null;
                    requestAnimationFrame(() => input?.focus());
                  }}
                  aria-label="Change e-mail"
                  className="absolute right-0 top-0 grid h-[54px] w-12 place-items-center"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden>
                    <path d="M11 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6" />
                    <path d="M17.5 3.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </Field>
        {editing && (
          <div className="-mt-2 mb-6 flex items-center gap-6">
            <PrimaryBtn type="submit">Save</PrimaryBtn>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setTried(false);
                setValue(email);
              }}
              className={tertiarySmCls}
            >
              cancel
            </button>
          </div>
        )}
      </form>

      <div className="relative pb-[29px]">
        <p className="pb-1 pl-3 text-[14px] font-normal leading-[21px] tracking-[1px]">Password</p>
        <div className="flex flex-col items-start gap-2 lg:flex-row lg:items-center lg:gap-6">
          <div className="flex h-[54px] w-full max-w-[422px] items-center border border-[#e5e5e5]! bg-[#f3f3f3] px-3 text-[16px] tracking-[2px] text-[#56575b]" aria-label="Password hidden">
            ••••••••
          </div>
          <button
            type="button"
            onClick={() => setStatus("Changing your password will be possible once online accounts launch.")}
            className={tertiarySmCls}
          >
            change password
          </button>
        </div>
      </div>
      <div className="max-w-[422px]">
        <Status text={status} />
      </div>
    </div>
  );
}

/* ---------- privacy ---------- */

function Privacy({ profile }: { profile: Profile }) {
  const updateProfile = useAccount((s) => s.updateProfile);
  const [news, setNews] = useState(profile.news);
  const [tailor, setTailor] = useState(profile.tailor);
  const [status, setStatus] = useState("");
  const dirty = news !== profile.news || tailor !== profile.tailor;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        updateProfile({ news, tailor });
        setStatus("Your preferences have been saved.");
      }}
    >
      <p className="mb-4 text-[14px] font-light leading-[18px] tracking-[0.6px]">
        We use your details to run your account, process your orders and, if you allow it, to keep you posted on what&apos;s new. You can
        change these choices whenever you like.
      </p>
      <p className="mb-4 text-[14px] font-light leading-[18px] tracking-[0.6px]">
        Having read the{" "}
        <a href="#" className="underline underline-offset-2">
          Privacy Policy
        </a>
        , I:
      </p>
      <Consent
        name="acct-news"
        value={news}
        onChange={(v) => {
          setNews(v);
          setStatus("");
        }}
        text="to receiving news about new arrivals, events and offers by e-mail, SMS or WhatsApp, in line with my preferences."
      />
      <Consent
        name="acct-tailor"
        value={tailor}
        onChange={(v) => {
          setTailor(v);
          setStatus("");
        }}
        text="to my purchases and preferences being used to tailor the pieces and services suggested to me."
      />
      <Status text={status} />
      <PrimaryBtn type="submit" disabled={!dirty} className="w-full sm:w-auto">
        Save changes
      </PrimaryBtn>
    </form>
  );
}

/* ---------- deactivation ---------- */

function Deactivate() {
  const router = useRouter();
  const removeAccount = useAccount((s) => s.removeAccount);
  const [asking, setAsking] = useState(false);
  return (
    <div>
      <p className="mb-4 text-[12px] leading-[18px] tracking-[0.4px]">
        Deactivating your account signs you out and removes your details, interests and addresses. You will need to register again to
        use a personal area.
      </p>
      {asking ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3" role="alertdialog" aria-label="Confirm account deactivation">
          <p className="w-full text-[14px] tracking-[0.5px]">Are you sure you want to deactivate your account?</p>
          <PrimaryBtn
            onClick={() => {
              removeAccount();
              router.push("/");
            }}
          >
            Deactivate
          </PrimaryBtn>
          <button type="button" onClick={() => setAsking(false)} className={tertiarySmCls}>
            keep my account
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className={cn(tertiarySmCls, "my-2")}>
          disable account
        </button>
      )}
    </div>
  );
}
