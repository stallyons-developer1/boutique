import { FREE_SHIPPING_FROM, SHIPPING_FEE } from "./cartLine";
import { formatPrice } from "./utils";
import { PACKAGING_COPY } from "./catalog";

/**
 * Copy for the /shipping page. Everything here mirrors what the cart and
 * checkout already promise (fee, free-shipping threshold, 3–5 working days,
 * boutique pick-up, cash on delivery, Pakistan only) — change it here and in
 * the checkout together when the delivery terms change.
 */
export type ShippingBlock = { label?: string; text: string };
export type ShippingSection = { title: string; blocks: ShippingBlock[] };

export const SHIPPING_PAGE: ShippingSection[] = [
  {
    title: "Gift packaging",
    blocks: [{ text: PACKAGING_COPY.lead }, ...PACKAGING_COPY.body.map((text) => ({ text }))],
  },
  {
    title: "Shipping times and costs",
    blocks: [
      {
        label: "Standard delivery",
        text: `Delivered to your door within 3 to 5 working days of your order confirmation, anywhere in Pakistan. ${formatPrice(SHIPPING_FEE)}, free on orders over ${formatPrice(FREE_SHIPPING_FROM)}.`,
      },
      {
        label: "Pick up in boutique",
        text: "Choose boutique pick-up at checkout and collect your order free of charge once we let you know it is ready.",
      },
    ],
  },
  {
    title: "Payment on delivery",
    blocks: [{ text: "You can pay in cash when your order arrives. Cash on delivery is available for every delivery within Pakistan." }],
  },
  {
    title: "Shipping restrictions",
    blocks: [
      { text: "We currently deliver to addresses in Pakistan only." },
      { text: "Please check that your name, address and telephone number are complete, so our courier can reach you on the day of delivery." },
    ],
  },
];
