import type { ReactNode } from "react";
import DevMascot from "./DevMascot";
import { SHOP_EMAIL } from "../data/shop";

export default function ShopChrome({
  children,
  current,
}: {
  children: ReactNode;
  current: "shop" | "thanks" | "cancel";
}) {
  return (
    <div className="shop-page">
      <a className="shop-skip" href="#shop-main">
        Skip to content
      </a>
      <header className="shop-header">
        <a className="shop-wordmark" href="/">
          Tuan Developments
        </a>
        <nav className="shop-nav" aria-label="Primary">
          <a href="/">Home</a>
          <a href="/shop/" aria-current={current === "shop" ? "page" : undefined}>
            Shop
          </a>
          <a href={`mailto:${SHOP_EMAIL}`}>Contact</a>
        </nav>
      </header>
      <main id="shop-main">{children}</main>
      <footer className="shop-footer">
        <div className="shop-footer-mascot">
          <DevMascot className="shop-dev shop-dev-small" />
          <p>Dev says: checkout is handled by Stripe. This site never sees your card.</p>
        </div>
        <p>
          <a href="/">Back to the desk</a>
          {" · "}
          <a href={`mailto:${SHOP_EMAIL}`}>{SHOP_EMAIL}</a>
        </p>
      </footer>
    </div>
  );
}
