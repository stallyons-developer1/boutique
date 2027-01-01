import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * The signed-in client, kept in this browser only.
 *
 * There is no account backend yet, so logging in / registering opens a local
 * profile (no password is ever stored) that the /account pages read and edit.
 * Swap these actions for real API calls when accounts go live.
 */

export type Choice = "" | "yes" | "no";

export type Profile = {
  email: string;
  title: string;
  first: string;
  last: string;
  nationality: string;
  language: string;
  /** yyyy-mm-dd */
  dob: string;
  phone: string;
  news: Choice;
  tailor: Choice;
};

export type Address = {
  id: string;
  first: string;
  last: string;
  line1: string;
  city: string;
  postcode: string;
  country: string;
  phone: string;
  preferred: boolean;
};

const blank = (email: string): Profile => ({
  email,
  title: "",
  first: "",
  last: "",
  nationality: "",
  language: "English",
  dob: "",
  phone: "",
  news: "",
  tailor: "",
});

const uid = () => Math.random().toString(36).slice(2, 10);

type AccountState = {
  hydrated: boolean;
  signedIn: boolean;
  profile: Profile | null;
  interests: string[];
  addresses: Address[];

  /** log in: keeps the saved profile when it is the same e-mail */
  signIn: (email: string) => void;
  register: (p: Omit<Profile, "language" | "dob" | "phone">) => void;
  signOut: () => void;
  /** "disable account": forgets everything on this device */
  removeAccount: () => void;

  updateProfile: (patch: Partial<Profile>) => void;
  setInterests: (ids: string[]) => void;
  saveAddress: (a: Omit<Address, "id"> & { id?: string }) => void;
  removeAddress: (id: string) => void;
};

export const useAccount = create<AccountState>()(
  persist(
    (set) => ({
      hydrated: false,
      signedIn: false,
      profile: null,
      interests: [],
      addresses: [],

      signIn: (email) =>
        set((s) => {
          const e = email.trim().toLowerCase();
          const same = s.profile?.email.toLowerCase() === e;
          return same
            ? { signedIn: true }
            : { signedIn: true, profile: blank(email.trim()), interests: [], addresses: [] };
        }),
      register: (p) => set({ signedIn: true, profile: { ...blank(p.email), ...p }, interests: [], addresses: [] }),
      signOut: () => set({ signedIn: false }),
      removeAccount: () => set({ signedIn: false, profile: null, interests: [], addresses: [] }),

      updateProfile: (patch) => set((s) => (s.profile ? { profile: { ...s.profile, ...patch } } : s)),
      setInterests: (ids) => set({ interests: ids }),
      saveAddress: (a) =>
        set((s) => {
          const id = a.id ?? uid();
          let list = a.id ? s.addresses.map((x) => (x.id === id ? { ...a, id } : x)) : [...s.addresses, { ...a, id }];
          // the first address is preferred; only one can be
          if (list.length === 1) list = [{ ...list[0], preferred: true }];
          else if (a.preferred) list = list.map((x) => ({ ...x, preferred: x.id === id }));
          return { addresses: list };
        }),
      removeAddress: (id) =>
        set((s) => {
          const list = s.addresses.filter((x) => x.id !== id);
          if (list.length && !list.some((x) => x.preferred)) list[0] = { ...list[0], preferred: true };
          return { addresses: list };
        }),
    }),
    {
      name: "maison:account:1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ signedIn: s.signedIn, profile: s.profile, interests: s.interests, addresses: s.addresses }),
      // read after mount (Navbar calls rehydrate) so server and client HTML agree
      skipHydration: true,
      onRehydrateStorage: () => () => useAccount.setState({ hydrated: true }),
    },
  ),
);

/** Reads the saved account once on the client. */
export function rehydrateAccount() {
  if (!useAccount.getState().hydrated) void useAccount.persist.rehydrate();
}
