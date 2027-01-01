import {
  SHOP_CATEGORIES,
  SHOP_PRODUCTS,
  contactMailto,
  productBuyUrl,
  quoteMailto,
  type ShopProduct,
} from "../data/shop";
import DevMascot from "./DevMascot";
import ShopChrome from "./ShopChrome";

function ProductActions({ product }: { product: ShopProduct }) {
  const buyUrl = productBuyUrl(product);

  if (buyUrl) {
    return (
      <div className="shop-actions">
        <a className="shop-btn shop-btn-primary" href={buyUrl}>
          Buy
        </a>
        {product.quote ? (
          <a className="shop-btn shop-btn-ghost" href={quoteMailto(product)}>
            Request a quote
          </a>
        ) : null}
      </div>
    );
  }

  if (product.quote) {
    return (
      <div className="shop-actions">
        <a className="shop-btn shop-btn-primary" href={quoteMailto(product)}>
          Request a quote
        </a>
        <span className="shop-soon">Coming soon</span>
      </div>
    );
  }

  if (product.available) {
    return (
      <div className="shop-actions">
        <a className="shop-btn shop-btn-primary" href={contactMailto(product)}>
          Contact me
        </a>
      </div>
    );
  }

  return (
    <div className="shop-actions">
      <span className="shop-soon">Coming soon</span>
      <a className="shop-btn shop-btn-ghost" href={contactMailto(product)}>
        Contact me
      </a>
    </div>
  );
}

function ProductCard({ product }: { product: ShopProduct }) {
  return (
    <article className="shop-card" data-placeholder={product.placeholder ? "true" : "false"}>
      <div className="shop-card-art">
        <img src={product.image} alt="" width="640" height="400" />
      </div>
      <div className="shop-card-body">
        <div className="shop-card-top">
          <h3>{product.name}</h3>
          {product.placeholder ? <span className="shop-pill">Placeholder</span> : null}
        </div>
        <p>{product.description}</p>
        <p className="shop-price">{product.priceLabel}</p>
        <ProductActions product={product} />
      </div>
    </article>
  );
}

export default function ShopPage() {
  return (
    <ShopChrome current="shop">
      <section className="shop-hero" aria-labelledby="shop-title">
        <div className="shop-hero-copy">
          <p className="shop-kicker">Tuan Developments shop</p>
          <h1 id="shop-title">Work, games, skills and files.</h1>
          <p className="shop-lede">
            Local AI setup, promo videos, studio games, agent skills and digital downloads. Dev is
            keeping the shelves tidy until the real Stripe links go up.
          </p>
          <nav className="shop-jump" aria-label="Shop sections">
            {SHOP_CATEGORIES.map((category) => (
              <a key={category.id} href={`#${category.id}`}>
                {category.title}
              </a>
            ))}
          </nav>
        </div>
        <figure className="shop-hero-dev">
          <DevMascot className="shop-dev" />
          <figcaption>I'm Dev. The buy buttons wake up when a Payment Link is pasted in.</figcaption>
        </figure>
      </section>

      <p className="shop-note">
        Placeholder shop: names, prices and Stripe links below are samples. Nothing here charges a
        card until a real <code>buy.stripe.com</code> link is added.
      </p>

      {SHOP_CATEGORIES.map((category) => {
        const items = SHOP_PRODUCTS.filter((product) => product.category === category.id);
        return (
          <section key={category.id} id={category.id} className="shop-section" aria-labelledby={`${category.id}-title`}>
            <h2 id={`${category.id}-title`}>{category.title}</h2>
            <p className="shop-section-blurb">{category.blurb}</p>
            <div className="shop-grid">
              {items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        );
      })}
    </ShopChrome>
  );
}
