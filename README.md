# Tuan Developments

Portfolio site for [tuandev.app](https://tuandev.app): apps, games and AI tools.

The live homepage is the desk (`live-home/index.html`). Older work stays at `/work/`. The shop is at `/shop`.

## Develop

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
```

GitHub Pages still publishes the built site. Do not change hosting.

## Shop

The catalog lives in one file: [`src/data/shop.ts`](src/data/shop.ts).

Each product has:

- `name`, `description`, `priceLabel`, `category` (`services` | `games` | `skills` | `assets`)
- `image` — a path under `public/`, e.g. `/shop/art/local-ai.svg`
- `stripeLink` — a Stripe Payment Link
- `available` — `true` only when the item can be sold
- `placeholder` — keep `true` until the listing is real
- `quote` — optional; services can show **Request a quote**

Current products, prices and links are placeholders.

### Add a product and paste a Stripe Payment Link

1. In Stripe, create a Payment Link for the product. No API keys belong in this repo.
2. Optional: set the Payment Link success URL to `https://tuandev.app/shop/thanks/` and the cancel URL to `https://tuandev.app/shop/cancel/`.
3. Copy a placeholder object in `src/data/shop.ts`, give it a new `id`, and edit the fields.
4. Paste the link into `stripeLink`. It must look like `https://buy.stripe.com/...`.
5. Set `available: true` and `placeholder: false`, and replace the placeholder price label.
6. Run `npm run build`. If `available` is true and the link is a real `buy.stripe.com` URL, the card shows **Buy**. Otherwise it shows **Coming soon** or **Contact me**.

Buy buttons are plain links. There is no backend and no Stripe secret on this site.
