/* ============================================================================
   Tuan Developments — Shop Catalog (single data file)
   ----------------------------------------------------------------------------
   HOW TO EDIT THIS FILE:
   1. Update any item below, or copy one object to add a new product.
   2. Create a Payment Link in your Stripe Dashboard (https://dashboard.stripe.com/payment-links).
      Optional: set Stripe's post-payment redirect URL to:
        https://tuandev.app/shop/thanks/
   3. Paste the https://buy.stripe.com/... URL into `stripeUrl`, set
      `available: true`, update `priceLabel`, and set `isPlaceholder: false`.
   4. Once your real catalog is live, set `showPlaceholderBanner: false` below.

   SAFETY RULE:
   - Items without a real `https://buy.stripe.com/...` URL (or with
     `available: false`) automatically show "Coming soon", "Contact me",
     or "Request a quote" — never a broken Buy button.
   ============================================================================ */

window.TUANDEV_SHOP = {
  config: {
    brandName: "Tuan Developments",
    contactEmail: "tabdullahrashid@tuandev.app",
    // Flip to false once you replace the placeholder items with your live Stripe links.
    showPlaceholderBanner: true,
    placeholderBannerText:
      "Placeholder catalog — sample items and prices are shown while Stripe Payment Links are being set up. Services are open for quote requests now.",
  },

  sections: [
    {
      id: "services",
      title: "Services",
      subtitle:
        "Hands-on local AI engineering (consumer GPUs, GGUF quantization, Hermes Agent setups) plus AI promo reels, talking-avatar videos, and infographics.",
    },
    {
      id: "games",
      title: "Games",
      subtitle:
        "Indie games, supporter packs, and soundtrack bundles built by Tuan Developments.",
    },
    {
      id: "skills",
      title: "Skills",
      subtitle:
        "Agent skills, Hermes plugins, workflow packs, and custom automation builds.",
    },
    {
      id: "assets",
      title: "Assets",
      subtitle:
        "Digital downloads — illustrated packs, UI kits, and reusable launch templates.",
    },
  ],

  products: [
    /* ============================ 1. SERVICES ============================ */
    {
      id: "service-local-ai-setup",
      category: "services",
      name: "Local AI & Hermes Agent Setup",
      tag: "Local AI",
      priceLabel: "From $290",
      description:
        "Private local LLMs and autonomous agents configured on your consumer GPU (Windows, Linux, or Mac) — zero cloud lock-in.",
      highlights: [
        "Private local LLM stack tuned for your exact VRAM",
        "Hermes Agent setup with plugins & local tool calling",
        "Walkthrough call + reproducible config notes",
      ],
      image: "/shop/images/service-local-ai.svg",
      imageAlt: "Illustration of a consumer GPU and private local LLM terminal",
      // Paste your Stripe Payment Link here (e.g. "https://buy.stripe.com/your_link_id")
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      allowQuote: true,
      fallbackAction: "quote",
      quoteSubject: "Quote request: Local AI & Hermes Agent Setup",
    },
    {
      id: "service-gguf-quantization",
      category: "services",
      name: "GGUF Quantization & GPU Tuning",
      tag: "Local AI",
      priceLabel: "From $180",
      description:
        "Custom GGUF quantization, imatrix calibration, and throughput tuning so your chosen model fits and flies on local hardware.",
      highlights: [
        "Targeted Q4/Q5/Q6 GGUF builds for your GPU",
        "Context length, KV-cache, and tok/s benchmarks",
        "Drop-in llama.cpp / Ollama / Hermes config",
      ],
      image: "/shop/images/service-gguf.svg",
      imageAlt: "Illustration of GGUF quantization and local inference setup",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      allowQuote: true,
      fallbackAction: "quote",
      quoteSubject: "Quote request: GGUF Quantization & GPU Tuning",
    },
    {
      id: "service-ai-promo-video",
      category: "services",
      name: "AI Promo Reels & Talking-Avatar Videos",
      tag: "AI Video",
      priceLabel: "From $240",
      description:
        "Punchy product promo reels and talking-avatar explainer videos for launches, social feeds, and landing pages.",
      highlights: [
        "30–90s launch reel or talking-avatar script & edit",
        "Voice sync, clean motion captions, and sound polish",
        "Delivered in vertical (9:16) and widescreen (16:9)",
      ],
      image: "/shop/images/service-ai-video.svg",
      imageAlt: "Illustration of a talking-avatar promo video editor and timeline",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      allowQuote: true,
      fallbackAction: "quote",
      quoteSubject: "Quote request: AI Promo Reel / Talking-Avatar Video",
    },
    {
      id: "service-infographics",
      category: "services",
      name: "Technical Infographics & Visual Packs",
      tag: "Infographics",
      priceLabel: "From $150",
      description:
        "Clear, shareable infographics that turn dense AI architectures, benchmarks, or product flows into visuals people actually read.",
      highlights: [
        "Custom diagrams tailored to your brand palette",
        "High-res PNG + editable vector / slide deliverables",
        "Sized for X, LinkedIn, docs, and pitch decks",
      ],
      image: "/shop/images/service-infographics.svg",
      imageAlt: "Illustration of technical charts and launch infographic cards",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      allowQuote: true,
      fallbackAction: "quote",
      quoteSubject: "Quote request: Technical Infographics & Visual Pack",
    },

    /* ============================= 2. GAMES ============================== */
    {
      id: "game-unbolt-supporter-pack",
      category: "games",
      name: "Unbolt: Supporter & Art Pack",
      tag: "Puzzle Game",
      priceLabel: "$9",
      description:
        "Support development of Unbolt: Inside Things with high-res wallpapers, behind-the-scenes level sketches, and bonus soundtrack loops.",
      highlights: [
        "Desktop & phone wallpaper set from Unbolt",
        "Early prototype breakdowns & puzzle notes",
        "Instant digital download via Stripe receipt",
      ],
      image: "/assets/desk/night/unbolt-3-360.webp",
      imageAlt: "Unbolt: Inside Things 3D screw puzzle game screenshot",
      imageFit: "contain",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      fallbackAction: "coming-soon",
      secondaryLink: {
        label: "Game support page",
        href: "/unbolt/",
      },
    },
    {
      id: "game-night-clinic-pass",
      category: "games",
      name: "Indie Prototype & Early Access Bundle",
      tag: "Indie Game",
      priceLabel: "$15",
      description:
        "Playable desktop builds, devlogs, and early-access test builds for upcoming Tuan Developments mini-games and experiments.",
      highlights: [
        "DRM-free desktop builds when each drop ships",
        "Direct feedback channel with Tuan",
        "Includes future minor updates in the bundle",
      ],
      image: "/shop/images/game-night-clinic.svg",
      imageAlt: "Illustration of a cozy night-themed handheld indie game console",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      fallbackAction: "contact",
      quoteSubject: "Interest: Indie Prototype & Early Access Bundle",
    },

    /* ============================= 3. SKILLS ============================= */
    {
      id: "skill-hermes-pro-pack",
      category: "skills",
      name: "Hermes Plugins Preset & Workflow Pack",
      tag: "Hermes Skills",
      priceLabel: "$19",
      description:
        "Curated agent skills, prompt presets, and ready-to-import configs for Tuan's Hermes Marketplace plugins (GIF Tool, Maps, Three.js Stage, Prompt Lab & more).",
      highlights: [
        "Copy-paste skill files & tested trigger prompts",
        "Multi-plugin workflow recipes for daily tasks",
        "Lifetime updates as new plugins ship",
      ],
      image: "/assets/desk/plugins/threejs-stage.webp",
      imageAlt: "Three.js Stage plugin preview for Hermes Agent",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      fallbackAction: "coming-soon",
    },
    {
      id: "skill-custom-hermes-plugin",
      category: "skills",
      name: "Custom Agent Skill / Hermes Plugin",
      tag: "Bespoke Skill",
      priceLabel: "From $250",
      description:
        "Need a specific tool, UI panel, or automation inside Hermes Agent? Commission a clean, scoped plugin or reusable skill pack.",
      highlights: [
        "Scoped specification before work begins",
        "Clean source code + install instructions",
        "Works with local or cloud LLM backends",
      ],
      image: "/assets/desk/plugins/screen-overlay.webp",
      imageAlt: "Screen Overlay plugin preview for Hermes Agent",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      allowQuote: true,
      fallbackAction: "contact",
      quoteSubject: "Inquiry: Custom Agent Skill / Hermes Plugin",
    },
    {
      id: "skill-model-playbook",
      category: "skills",
      name: "Local Agent Prompt & Model Playbook",
      tag: "Skill Pack",
      priceLabel: "$14",
      description:
        "Practical skill templates for routing tasks across small local models and frontier models without blowing through token budgets.",
      highlights: [
        "Structured system prompts for tool-calling agents",
        "Local vs. cloud model routing cheat sheet",
        "Markdown + JSON templates ready to drop in",
      ],
      image: "/assets/desk/plugins/model-explainer.webp",
      imageAlt: "Model Explainer plugin preview showing model specs and speed",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      fallbackAction: "coming-soon",
    },

    /* ============================= 4. ASSETS ============================= */
    {
      id: "asset-night-desk-ui-kit",
      category: "assets",
      name: "Night-Desk UI & Icon Starter Kit",
      tag: "UI Template",
      priceLabel: "$19",
      description:
        "Crisp dark-indigo panels, bold comic-ink pill buttons, window chrome, and 40+ matching SVG icons inspired by the tuandev.app desk.",
      highlights: [
        "Plain CSS custom properties + HTML snippets",
        "40+ hand-tuned SVG icons with crisp strokes",
        "Commercial license for personal & client sites",
      ],
      image: "/shop/images/asset-ui-kit.svg",
      imageAlt: "Night-Desk UI kit preview with indigo window chrome and buttons",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      fallbackAction: "coming-soon",
    },
    {
      id: "asset-mascot-sticker-pack",
      category: "assets",
      name: "Illustrated Mascot & Sticker Pack",
      tag: "Art Pack",
      priceLabel: "$12",
      description:
        "A playful set of 24 vector stickers, sparkles, speech bubbles, and night-sky spot illustrations for indie apps, Discord servers, and launches.",
      highlights: [
        "Clean editable SVG + 2x/3x transparent PNGs",
        "Matching sparkle, badge, and bubble accents",
        "Ready for web, iOS, and social posts",
      ],
      image: "/shop/images/asset-mascot-pack.svg",
      imageAlt: "Illustrated sticker sheet with hooded character and sparkles",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      fallbackAction: "coming-soon",
    },
    {
      id: "asset-launch-templates",
      category: "assets",
      name: "Launch Deck & Infographic Templates",
      tag: "Templates",
      priceLabel: "$16",
      description:
        "Reusable dark-mode diagram layouts, comparison grids, and social cards for announcing apps, indie games, and AI tools.",
      highlights: [
        "12 modular layouts (16:9, 4:5, and square)",
        "Clean architecture & feature-breakdown frames",
        "Editable SVG, Figma-friendly, and print-ready",
      ],
      image: "/shop/images/asset-infographic-kit.svg",
      imageAlt: "Launch deck and technical infographic template cards",
      stripeUrl: "",
      available: false,
      isPlaceholder: true,
      fallbackAction: "contact",
      quoteSubject: "Interest: Launch Deck & Infographic Templates",
    },
  ],
};
