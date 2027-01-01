# Tuan Developments (`tuandev.app`)

Static site deployed directly from the `gh-pages` branch via GitHub Pages.

## Shop (`/shop/`)

The shop lives at `https://tuandev.app/shop/` as a standalone static page using plain **Stripe Payment Links** (`https://buy.stripe.com/...`) — no backend, no Stripe API keys, and no secrets.

### Shop files

- `shop/products.js` — **Single data file** containing all products, categories, prices, images, and Stripe Payment Links.
- `shop/index.html`, `shop/shop.css`, `shop/shop.js` — Shop page UI and rendering logic.
- `shop/thanks/index.html` — Optional post-checkout confirmation page (`https://tuandev.app/shop/thanks/`).
- `shop/cancel/index.html` — Optional checkout-canceled page (`https://tuandev.app/shop/cancel/`).
- `shop/images/` — Local SVG thumbnails for shop cards.

### How to add a product and paste in a Stripe Payment Link

1. **Create a Payment Link in Stripe**
   - Open [Stripe Payment Links](https://dashboard.stripe.com/payment-links) and click **New**.
   - Add your product name, price, and any digital delivery notes.
   - *(Optional)* Under **After payment**, choose **Don't show confirmation page → Redirect customers to your website** and enter:
     ```
     https://tuandev.app/shop/thanks/
     ```
   - Copy the generated `https://buy.stripe.com/...` link.

2. **Edit `shop/products.js`**
   - Find an existing placeholder item in `window.TUANDEV_SHOP.products` (or copy one to add a new product).
   - Set these fields:
     ```js
     {
       id: "my-product-slug",
       category: "services", // "services" | "games" | "skills" | "assets"
       name: "Local AI & Hermes Agent Setup",
       tag: "Local AI",
       priceLabel: "$290",
       description: "Short one-sentence description of what the buyer gets.",
       highlights: [
         "First key deliverable",
         "Second key deliverable",
       ],
       image: "/shop/images/service-local-ai.svg",
       imageAlt: "Accessible description of the thumbnail",
       stripeUrl: "https://buy.stripe.com/your_real_link_id",
       available: true,
       isPlaceholder: false,
       allowQuote: true, // Optional: keeps a secondary "Request a quote" email button on services
     }
     ```
   - Any item with `available: false` or without a real `https://buy.stripe.com/...` link automatically shows **Request a quote**, **Contact me**, or **Coming soon** instead of a broken Buy button.

3. **Hide the preview notice banner**
   - Once your live items are in place, set `showPlaceholderBanner: false` near the top of `shop/products.js`.

4. **Commit and push to `gh-pages`**
   - No build step is required for `shop/products.js` — pushing to `gh-pages` publishes the updated catalog directly to `https://tuandev.app/shop/`.

### Note on the home page `Shop` button

The home page (`index.html` and `assets/main-Phurxbii.js`) adds one `Shop` pill link (`<a href="/shop/" draggable="false">Shop</a>`) inside `<nav class="night-links" aria-label="Primary">` beside `About` and `Contact`. If you later rebuild the desk home page from local source, include that same `<a href="/shop/" draggable="false">Shop</a>` inside `.night-links` so the button stays in place.
