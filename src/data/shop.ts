/**
 * Shop catalog — edit this file to add or change products.
 *
 * PLACEHOLDERS: every item below is a stand-in. Names, prices, images and
 * Stripe links are not real offers yet. Leave `stripeLink` empty (or not a
 * https://buy.stripe.com/... URL) and the shop shows “Coming soon” or
 * “Contact me” instead of a Buy button.
 *
 * After you create a Stripe Payment Link:
 *   1. Paste the https://buy.stripe.com/... URL into `stripeLink`
 *   2. Set `available` to true
 *   3. Replace the placeholder price label with the real price
 *
 * Do not list abandoned projects in this catalog.
 */

export const SHOP_EMAIL = "tabdullahrashid@tuandev.app";

export type ShopCategory = "services" | "games" | "skills" | "assets";

export type ShopProduct = {
  id: string;
  name: string;
  description: string;
  priceLabel: string;
  category: ShopCategory;
  image: string;
  /** Stripe Payment Link, e.g. https://buy.stripe.com/xxxxx — empty until you have one. */
  stripeLink: string;
  available: boolean;
  /** Shown on the card so visitors know this is not a live offer yet. */
  placeholder: boolean;
  /** Services can offer a quote request even before a Payment Link exists. */
  quote?: boolean;
};

export const SHOP_CATEGORIES: {
  id: ShopCategory;
  title: string;
  blurb: string;
}[] = [
  {
    id: "services",
    title: "Services",
    blurb: "Local AI setup, plus promo reels, talking-avatar videos and infographics.",
  },
  {
    id: "games",
    title: "Games",
    blurb: "Playable builds, extras and studio game work.",
  },
  {
    id: "skills",
    title: "Skills",
    blurb: "Agent skills and plugins you can drop into a local setup.",
  },
  {
    id: "assets",
    title: "Assets",
    blurb: "Digital downloads: art, templates and studio files.",
  },
];

export const SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: "placeholder-local-ai-setup",
    name: "PLACEHOLDER — Local AI setup",
    description:
      "Private local LLMs and agents on a consumer GPU, including GGUF quantization and Hermes agent setup. Placeholder listing until the real offer and Stripe link are ready.",
    priceLabel: "Placeholder · from $000",
    category: "services",
    image: "/shop/art/local-ai.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
    quote: true,
  },
  {
    id: "placeholder-gguf-quantization",
    name: "PLACEHOLDER — GGUF quantization",
    description:
      "Turn a model into a GGUF build sized for your GPU and RAM. Placeholder listing — not for sale yet.",
    priceLabel: "Placeholder · $000",
    category: "services",
    image: "/shop/art/gguf.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
    quote: true,
  },
  {
    id: "placeholder-hermes-agent-setup",
    name: "PLACEHOLDER — Hermes agent setup",
    description:
      "Install and configure Hermes Agent on your machine, with local models and the plugins you actually use. Placeholder listing.",
    priceLabel: "Placeholder · $000",
    category: "services",
    image: "/shop/art/hermes.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
    quote: true,
  },
  {
    id: "placeholder-promo-reel",
    name: "PLACEHOLDER — Promo reel",
    description:
      "A short AI video reel for an app, game or launch. Placeholder listing until the real package and Stripe link are ready.",
    priceLabel: "Placeholder · from $000",
    category: "services",
    image: "/shop/art/reel.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
    quote: true,
  },
  {
    id: "placeholder-talking-avatar",
    name: "PLACEHOLDER — Talking-avatar video",
    description:
      "A talking-avatar video for a product walkthrough or announcement. Placeholder listing.",
    priceLabel: "Placeholder · from $000",
    category: "services",
    image: "/shop/art/avatar.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
    quote: true,
  },
  {
    id: "placeholder-infographic",
    name: "PLACEHOLDER — Infographic",
    description:
      "A clear infographic for a product, plugin or launch post. Placeholder listing.",
    priceLabel: "Placeholder · $000",
    category: "services",
    image: "/shop/art/infographic.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
    quote: true,
  },
  {
    id: "placeholder-game-build",
    name: "PLACEHOLDER — Studio game extra",
    description:
      "A paid game extra or studio build. Placeholder listing — Unbolt stays on the App Store; this card is only a shop sample.",
    priceLabel: "Placeholder · $000",
    category: "games",
    image: "/assets/desk/night/unbolt-icon.webp",
    stripeLink: "",
    available: false,
    placeholder: true,
  },
  {
    id: "placeholder-game-soundtrack",
    name: "PLACEHOLDER — Game soundtrack pack",
    description:
      "A downloadable soundtrack or audio pack from a studio game. Placeholder listing.",
    priceLabel: "Placeholder · $000",
    category: "games",
    image: "/shop/art/game.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
  },
  {
    id: "placeholder-agent-skill",
    name: "PLACEHOLDER — Agent skill pack",
    description:
      "A downloadable agent skill for local setups. Placeholder listing — not a live Marketplace item.",
    priceLabel: "Placeholder · $000",
    category: "skills",
    image: "/shop/art/skill.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
  },
  {
    id: "placeholder-hermes-plugin-pack",
    name: "PLACEHOLDER — Hermes plugin pack",
    description:
      "A paid plugin or skill bundle for Hermes Agent. Placeholder listing.",
    priceLabel: "Placeholder · $000",
    category: "skills",
    image: "/assets/desk/plugins/maps.webp",
    stripeLink: "",
    available: false,
    placeholder: true,
  },
  {
    id: "placeholder-art-pack",
    name: "PLACEHOLDER — Desk art pack",
    description:
      "Digital art downloads from the studio desk. Placeholder listing until the files and Stripe link exist.",
    priceLabel: "Placeholder · $000",
    category: "assets",
    image: "/shop/art/artpack.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
  },
  {
    id: "placeholder-template-pack",
    name: "PLACEHOLDER — Template pack",
    description:
      "Templates for posts, infographics or product pages. Placeholder listing.",
    priceLabel: "Placeholder · $000",
    category: "assets",
    image: "/shop/art/templates.svg",
    stripeLink: "",
    available: false,
    placeholder: true,
  },
];

export function stripePaymentLink(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname !== "buy.stripe.com") return null;
    if (parsed.pathname.length < 2) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function productBuyUrl(product: ShopProduct): string | null {
  if (!product.available) return null;
  return stripePaymentLink(product.stripeLink);
}

export function quoteMailto(product: ShopProduct): string {
  const subject = encodeURIComponent(`Quote request: ${product.name.replace(/^PLACEHOLDER — /, "")}`);
  const body = encodeURIComponent(
    `Hi Tuan,\n\nI'd like a quote for ${product.name.replace(/^PLACEHOLDER — /, "")}.\n\n`,
  );
  return `mailto:${SHOP_EMAIL}?subject=${subject}&body=${body}`;
}

export function contactMailto(product: ShopProduct): string {
  const subject = encodeURIComponent(`Shop: ${product.name.replace(/^PLACEHOLDER — /, "")}`);
  return `mailto:${SHOP_EMAIL}?subject=${subject}`;
}
