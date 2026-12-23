/** Join class names, ignoring falsy values. */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Format a number as PKR currency. */
export function formatPrice(amount: number) {
  return "Rs " + amount.toLocaleString("en-PK");
}

/** Tailwind `object-*` position class → CSS object-position for thumbnails. */
export const posOf = (cls?: string) =>
  cls === "object-top" ? "top" : cls === "object-bottom" ? "bottom" : "center";
