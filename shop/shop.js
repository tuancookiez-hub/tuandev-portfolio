(function () {
  "use strict";

  const data = window.TUANDEV_SHOP;
  if (!data) return;

  const { config, sections, products } = data;
  const email = config.contactEmail || "tabdullahrashid@tuandev.app";

  function isLiveStripeUrl(url) {
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed.startsWith("https://buy.stripe.com/")) return false;
    if (/PLACEHOLDER|REPLACE|YOUR_LINK|EXAMPLE/i.test(trimmed)) return false;
    return trimmed.length > "https://buy.stripe.com/".length;
  }

  function makeMailto(subject, body) {
    const params = new URLSearchParams();
    if (subject) params.set("subject", subject);
    if (body) params.set("body", body);
    return `mailto:${email}?${params.toString().replace(/\+/g, "%20")}`;
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else node.setAttribute(k, String(v));
      }
    }
    if (Array.isArray(children)) {
      for (const child of children) {
        if (child) node.appendChild(child);
      }
    }
    return node;
  }

  function renderBanner() {
    const banner = document.getElementById("placeholder-banner");
    const bannerText = document.getElementById("placeholder-banner-text");
    if (!banner || !bannerText) return;
    if (config.showPlaceholderBanner) {
      bannerText.textContent = config.placeholderBannerText;
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  function buildActions(product) {
    const actions = el("div", { class: "product-actions" });
    const hasStripe = product.available === true && isLiveStripeUrl(product.stripeUrl);

    if (hasStripe) {
      actions.appendChild(
        el("a", {
          class: "shop-btn is-primary",
          href: product.stripeUrl.trim(),
          target: "_blank",
          rel: "noopener noreferrer",
          text: product.category === "services" ? "Book with Stripe ↗" : "Buy with Stripe ↗",
        })
      );

      if (product.allowQuote || product.category === "services") {
        actions.appendChild(
          el("a", {
            class: "shop-btn",
            href: makeMailto(
              product.quoteSubject || `Quote request: ${product.name}`,
              `Hi Tuan,\n\nI'd like to ask about "${product.name}". Here's a quick summary of what I need:\n\n`
            ),
            text: "Request a quote",
          })
        );
      }
      return actions;
    }

    // No live Stripe Payment Link yet: never show a broken Buy button.
    const fallback = product.fallbackAction || (product.category === "services" ? "quote" : "coming-soon");

    if (fallback === "quote") {
      actions.appendChild(
        el("a", {
          class: "shop-btn is-primary",
          href: makeMailto(
            product.quoteSubject || `Quote request: ${product.name}`,
            `Hi Tuan,\n\nI'd like to request a quote for "${product.name}". Here's what I'm looking to build:\n\n`
          ),
          text: "Request a quote",
        })
      );
      actions.appendChild(
        el("span", {
          class: "product-status-note",
          text: "Stripe checkout coming soon",
        })
      );
    } else if (fallback === "contact") {
      actions.appendChild(
        el("a", {
          class: "shop-btn is-primary",
          href: makeMailto(
            product.quoteSubject || `Inquiry: ${product.name}`,
            `Hi Tuan,\n\nI'm interested in "${product.name}" from the Tuan Developments shop.\n\n`
          ),
          text: "Contact me",
        })
      );
      actions.appendChild(
        el("span", {
          class: "product-status-note",
          text: "Coming soon",
        })
      );
    } else {
      actions.appendChild(
        el("span", {
          class: "shop-btn is-disabled",
          "aria-disabled": "true",
          text: "Coming soon",
        })
      );
      if (product.secondaryLink && product.secondaryLink.href) {
        actions.appendChild(
          el("a", {
            class: "shop-btn",
            href: product.secondaryLink.href,
            text: product.secondaryLink.label || "Learn more",
          })
        );
      } else {
        actions.appendChild(
          el("a", {
            class: "shop-btn",
            href: makeMailto(
              `Notify me: ${product.name}`,
              `Hi Tuan,\n\nPlease let me know when "${product.name}" is available.\n\n`
            ),
            text: "Contact me",
          })
        );
      }
    }

    return actions;
  }

  function renderCard(product) {
    const hasStripe = product.available === true && isLiveStripeUrl(product.stripeUrl);

    const media = el(
      "div",
      {
        class: `product-media${product.imageFit === "contain" ? " is-contain" : ""}`,
      },
      [
        el("img", {
          src: product.image,
          alt: product.imageAlt || product.name,
          decoding: "sync",
        }),
        el("div", { class: "card-badges" }, [
          product.tag ? el("span", { class: "badge", text: product.tag }) : null,
          hasStripe
            ? el("span", { class: "badge is-live", text: "Available" })
            : product.isPlaceholder
              ? el("span", { class: "badge is-sample", text: "Placeholder" })
              : null,
        ]),
      ]
    );

    const bodyChildren = [
      el("div", { class: "product-top" }, [
        el("h3", { class: "product-title", text: product.name }),
        el("span", { class: "product-price", text: product.priceLabel }),
      ]),
      el("p", { class: "product-desc", text: product.description }),
    ];

    if (Array.isArray(product.highlights) && product.highlights.length > 0) {
      const list = el(
        "ul",
        { class: "product-points" },
        product.highlights.map((pt) => el("li", { text: pt }))
      );
      bodyChildren.push(list);
    }

    bodyChildren.push(buildActions(product));

    return el("article", { class: "product-card", "data-product-id": product.id }, [
      media,
      el("div", { class: "product-body" }, bodyChildren),
    ]);
  }

  function renderCatalog() {
    const container = document.getElementById("shop-sections");
    const tabsRoot = document.getElementById("filter-tabs");
    const filterMeta = document.getElementById("filter-meta");
    if (!container || !tabsRoot) return;

    const counts = { all: products.length };
    for (const sec of sections) {
      counts[sec.id] = products.filter((p) => p.category === sec.id).length;
    }

    // Build filter buttons
    const tabDefs = [{ id: "all", title: "All" }, ...sections.map((s) => ({ id: s.id, title: s.title }))];
    const tabButtons = [];

    for (const tab of tabDefs) {
      const btn = el(
        "button",
        {
          type: "button",
          class: "filter-tab",
          "data-filter": tab.id,
          "aria-pressed": tab.id === "all" ? "true" : "false",
        },
        [
          el("span", { text: tab.title }),
          el("span", { class: "tab-count", text: String(counts[tab.id] || 0) }),
        ]
      );
      tabsRoot.appendChild(btn);
      tabButtons.push(btn);
    }

    // Build all 4 sections
    const sectionNodes = [];
    for (const sec of sections) {
      const items = products.filter((p) => p.category === sec.id);
      const grid = el(
        "div",
        { class: `product-grid${items.length >= 3 && sec.id !== "services" ? " is-three" : ""}` },
        items.map(renderCard)
      );

      const secEl = el(
        "section",
        {
          id: sec.id,
          class: "catalog-section",
          "aria-labelledby": `heading-${sec.id}`,
        },
        [
          el("div", { class: "section-head" }, [
            el("div", { class: "section-head-row" }, [
              el("h2", { id: `heading-${sec.id}`, text: sec.title }),
              el("span", {
                class: "section-count",
                text: `${items.length} ${items.length === 1 ? "item" : "items"}`,
              }),
            ]),
            el("p", { class: "section-subtitle", text: sec.subtitle }),
          ]),
          grid,
        ]
      );

      container.appendChild(secEl);
      sectionNodes.push(secEl);
    }

    function applyFilter(filterId) {
      for (const btn of tabButtons) {
        btn.setAttribute("aria-pressed", btn.dataset.filter === filterId ? "true" : "false");
      }
      let shown = 0;
      for (const secNode of sectionNodes) {
        const visible = filterId === "all" || secNode.id === filterId;
        secNode.hidden = !visible;
        if (visible) {
          shown += counts[secNode.id] || 0;
        }
      }
      if (filterMeta) {
        filterMeta.textContent =
          filterId === "all"
            ? `Showing all ${shown} items across ${sections.length} categories`
            : `Showing ${shown} ${shown === 1 ? "item" : "items"} in ${sections.find((s) => s.id === filterId)?.title || filterId}`;
      }
    }

    for (const btn of tabButtons) {
      btn.addEventListener("click", () => {
        const next = btn.dataset.filter || "all";
        applyFilter(next);
      });
    }

    // Support direct hash navigation like /shop/#services
    const hash = window.location.hash.replace(/^#/, "");
    if (sections.some((s) => s.id === hash)) {
      applyFilter("all");
      const target = document.getElementById(hash);
      if (target) target.scrollIntoView();
    } else {
      applyFilter("all");
    }
  }

  function wireMascot() {
    const btn = document.getElementById("dev-shop-btn");
    const bubble = document.getElementById("dev-shop-say");
    if (!btn || !bubble) return;

    const lines = [
      "Welcome to the shelf. Everything here ships straight from Tuan.",
      "Need a local LLM or Hermes setup? Hit Request a quote below.",
      "Checkout runs through Stripe Payment Links — no account needed.",
      "Pssst: I'm guarding the desk while you browse.",
    ];
    let idx = 0;
    let timer = 0;

    btn.addEventListener("click", () => {
      idx = (idx + 1) % lines.length;
      bubble.textContent = lines[idx];
      btn.classList.add("is-bouncing");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => btn.classList.remove("is-bouncing"), 260);
    });
  }

  renderBanner();
  renderCatalog();
  wireMascot();
})();
