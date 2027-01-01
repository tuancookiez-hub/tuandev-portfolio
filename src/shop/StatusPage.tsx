import ShopChrome from "./ShopChrome";
import DevMascot from "./DevMascot";
import { SHOP_EMAIL } from "../data/shop";

export function ThanksPage() {
  return (
    <ShopChrome current="thanks">
      <section className="shop-status" aria-labelledby="thanks-title">
        <DevMascot className="shop-dev" />
        <h1 id="thanks-title">Payment received.</h1>
        <p>
          Thanks for buying from Tuan Developments. Stripe has the receipt. If you bought a service,
          I'll follow up by email.
        </p>
        <div className="shop-actions">
          <a className="shop-btn shop-btn-primary" href="/shop/">
            Back to the shop
          </a>
          <a className="shop-btn shop-btn-ghost" href="/">
            Home
          </a>
        </div>
      </section>
    </ShopChrome>
  );
}

export function CancelPage() {
  return (
    <ShopChrome current="cancel">
      <section className="shop-status" aria-labelledby="cancel-title">
        <DevMascot className="shop-dev" />
        <h1 id="cancel-title">Checkout cancelled.</h1>
        <p>
          No charge was made. You can pick another item, or email {SHOP_EMAIL} if you want a quote
          instead.
        </p>
        <div className="shop-actions">
          <a className="shop-btn shop-btn-primary" href="/shop/">
            Back to the shop
          </a>
          <a className="shop-btn shop-btn-ghost" href={`mailto:${SHOP_EMAIL}`}>
            Contact me
          </a>
        </div>
      </section>
    </ShopChrome>
  );
}
