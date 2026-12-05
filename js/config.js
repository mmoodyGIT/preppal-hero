// =============================================================================
// PrepPal Hero: ONE place for brand copy, prices, rules, odds, links, and names.
// Colors/fonts live in css/tokens.css. Meals live in js/data/menu.js.
// Values marked TODO-BRAND are guesses; see BRAND.md.
// =============================================================================

export const CONFIG = {
  // ---------------------------------------------------------------------------
  // Brand
  // ---------------------------------------------------------------------------
  brand: {
    name: "PrepPal",
    tagline: "Your week, prepped.",
    themeColor: "#244b35",
    assistantName: "Prep",
    assistantDescriptor: "PrepPal's AI helper",
    gameName: "PrepPal Hero",
    chainName: "PrepPal Chain",
    campusName: "PrepPal Campus",
    campusArea: "Trinity + a 3-mile radius",
  },

  // ---------------------------------------------------------------------------
  // Site-wide labels (copy rules: every simulated thing says SIMULATED)
  // ---------------------------------------------------------------------------
  labels: {
    simulated: "SIMULATED",
    demoPill: "Class project · Demo",
    ribbon:
      "PrepPal is a fictional class-project demo. Orders, NFTs, and blockchain features are SIMULATED.",
    footer:
      "PrepPal is a fictional brand created for a university marketing class project. No real orders, payments, cryptocurrency, or NFTs are involved. No personal data is collected.",
    footerStripLeft: "Fictional brand · No real orders or payments",
    footerStripRight: "PrepPal / class-project demo",
    nutritionDisclaimer:
      "Illustrative nutrition estimate — demo only, not PrepPal nutrition facts.",
    allergenDisclaimer:
      "Allergen details aren't verified in this demo. Cross-contact is possible; no allergen-free guarantee.",
    earnedNotBought: "Spins are earned through play only — never sold. Odds are published. (SIMULATED NFT)",
  },

  // ---------------------------------------------------------------------------
  // Navigation (order = top nav order)
  // ---------------------------------------------------------------------------
  nav: [
    { href: "index.html", label: "Home" },
    { href: "menu.html", label: "Menu & Build Your Box" },
    { href: "orders.html", label: "My Orders" },
    { href: "play.html", label: "Play PrepPal Hero", highlight: true },
    { href: "locker.html", label: "My Locker (NFTs)" },
    { href: "chain.html", label: "PrepPal Chain" },
    { href: "prep.html", label: "Ask Prep" },
  ],
  footerNav: [
    { href: "about.html", label: "How It Works (for instructor)" },
    { href: "metrics.html", label: "Metrics" },
  ],

  // ---------------------------------------------------------------------------
  // Plans, extras, delivery (from the old site + chatbot deck)
  // ---------------------------------------------------------------------------
  plans: [
    { id: "lite", name: "Lite", meals: 5, pricePerWeek: 42, blurb: "5 meals each week" },
    { id: "standard", name: "Standard", meals: 10, pricePerWeek: 79, blurb: "10 meals each week", featured: true },
    { id: "athlete", name: "Athlete", meals: 14, pricePerWeek: 109, blurb: "14 meals each week" },
  ],
  pricingNote: "From $7.79 per meal. Prices include tax.",
  allowRepeatMeals: true, // TODO-BRAND: deck lists "repeated meals" as supported

  extras: [
    { id: "protein", label: "Add a protein", detail: "One extra 2 oz portion", price: 3, perMeal: true },
    { id: "shake", label: "Protein shake", detail: "Chocolate, vanilla, or strawberry", price: 4, flavors: ["Chocolate", "Vanilla", "Strawberry"] }, // TODO-BRAND flavors
    { id: "guac", label: "Guacamole", detail: "Side cup", price: 2 },
    { id: "sauce", label: "Sauce", detail: "Extra side sauce", price: 1 },
  ],

  delivery: {
    day: "Sunday",
    window: "4–8 PM",
    cutoff: "Thursday 11:59 PM",
    area: "Trinity + a 3-mile radius",
    zones: [
      { id: 1, name: "Zone 1", example: "City Vista", fee: { lite: 0, standard: 0, athlete: 0 } },
      { id: 2, name: "Zone 2", example: "", fee: { lite: 3, standard: 0, athlete: 0 } },
    ],
    // Shown on order confirmations. TODO-BRAND: Hero spec said "pickup tomorrow 11am–2pm at the
    // campus counter"; the old brand delivers Sundays. Pick one.
    confirmationLine: "Delivered to campus Sunday, 4–8 PM (SIMULATED).",
  },

  orderNumberPrefix: "PP-24",

  // ---------------------------------------------------------------------------
  // Streak + unlock
  // ---------------------------------------------------------------------------
  streak: {
    daysToUnlock: 14,
    prefilledDemoDays: 9, // "9/14 days — keep ordering to unlock"
  },

  // ---------------------------------------------------------------------------
  // Demo access (team request): the game is playable anytime, a few clothing
  // NFTs are already in the Locker, and "Skip to Day 14" is always available.
  // ---------------------------------------------------------------------------
  demo: {
    gameAlwaysOpen: true,     // false = Play stays locked until the 14-day streak
    alwaysAllowSkip: true,    // Skip to Day 14 works without Presenter mode
    startingItems: ["leafy-beanie", "fresh-kicks", "prep-apron", "avocado-hoodie"],
    startingEquipped: ["avocado-hoodie", "fresh-kicks"],
  },

  // ---------------------------------------------------------------------------
  // Avatar power-up stages (energy language only — never body-shape words)
  // ---------------------------------------------------------------------------
  stages: [
    { id: 1, name: "Running on Empty", min: 0, battery: 10, burst: "YAWN…" },
    { id: 2, name: "Warming Up", min: 200, battery: 40, burst: "WARMING UP!" },
    { id: 3, name: "Fueled", min: 400, battery: 75, burst: "FUELED!" },
    { id: 4, name: "Powered Up", min: 700, battery: 95, burst: "POW!" },
    { id: 5, name: "PrepPal Hero", min: 1000, battery: 100, burst: "HERO!" },
  ],
  stageTweenMs: 600,

  // ---------------------------------------------------------------------------
  // Fuel Quiz Arena
  // ---------------------------------------------------------------------------
  quiz: {
    questionsPerRun: 10,
    secondsPerQuestion: 15,
    pointsCorrect: 50,
    maxSpeedBonus: 25,            // scaled by timeLeft / secondsPerQuestion
    streakMultipliers: [          // highest matching row wins; applies to the answer that reaches it
      { streak: 5, multiplier: 2 },
      { streak: 3, multiplier: 1.5 },
    ],
    revealMs: 2000,               // show correct answer + explanation; Enter skips
    difficultyMix: { easy: 0.4, medium: 0.4, hard: 0.2 },
    // Max possible = 1,276 (rules.maxPossibleScore). 1,000 needs ~all correct and quick.
  },

  // ---------------------------------------------------------------------------
  // Rewards
  // ---------------------------------------------------------------------------
  rewards: {
    spinThreshold: 500,           // run score ≥ this → 1 Prize Wheel spin
    heroThreshold: 1000,          // run score ≥ this → Hero Pass (rules in js/nft.js)
    maxActiveHeroPasses: 1,
  },

  // ---------------------------------------------------------------------------
  // Prize Wheel: published odds. Wedges are drawn proportional to these.
  // ---------------------------------------------------------------------------
  rarities: [
    { id: "common", name: "Common", odds: 0.60, maxSupply: 5000, color: "var(--rarity-common)" },
    { id: "rare", name: "Rare", odds: 0.30, maxSupply: 1000, color: "var(--rarity-rare)" },
    { id: "epic", name: "Epic", odds: 0.09, maxSupply: 250, color: "var(--rarity-epic)" },
    { id: "legendary", name: "Legendary", odds: 0.01, maxSupply: 100, color: "var(--rarity-legendary)" },
  ],
  wheel: {
    spinMs: 4000,
    minRotations: 5,
    mintingMs: 1500,
    soundDefaultOn: false,
  },

  // ---------------------------------------------------------------------------
  // Hero Pass (discount NFT)
  // ---------------------------------------------------------------------------
  heroPass: {
    name: "PrepPal Hero Pass — 15% Off",
    percent: 15,
    codePrefix: "PREP-15-",
    codeAlphabet: "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", // no O/0/I/1
    codeLength: 4,
    validDays: 14,
    maxUses: 1,
  },

  // ---------------------------------------------------------------------------
  // PrepPal Chain (SIMULATED)
  // ---------------------------------------------------------------------------
  chain: {
    genesisMessage: "PrepPal Chain Genesis — Your week, prepped.",
    mintFromAddress: "0x0000000000000000000000000000000000000000", // ERC-721 mints come "from" the zero address
    tokenIdPad: 4,
  },

  // ---------------------------------------------------------------------------
  // Prep (AI assistant)
  // ---------------------------------------------------------------------------
  prep: {
    apiPath: "/api/chat",
    timeoutMs: 8000,
    historyMessages: 12,
    maxMessageChars: 1000,
    quickReplies: [
      "What's on the menu?",
      "Recommend a high-protein box",
      "How do I play PrepPal Hero?",
      "What are the wheel odds?",
      "Redeem my Hero Pass",
      "What is PrepPal Chain?",
      "Is my data private?",
    ],
    can: [
      "Answer questions about PrepPal meals, plans, prices, and delivery",
      "Recommend a box by goal: high-protein, vegetarian, budget, or variety",
      "Build a sample order right in the chat",
      "Explain PrepPal Hero: rules, stages, wheel odds, NFTs, and PrepPal Chain",
      "Validate your Hero Pass on PrepPal Chain and apply 15% off",
    ],
    limits: [
      "No medical, diet-therapy, weight-loss, or allergy advice. Prep suggests a doctor or registered dietitian instead",
      "Never asks for your weight, health conditions, or payment details",
      "Only uses meals from the PrepPal menu and never invents new ones",
      "Never claims orders, NFTs, or payments are real. They're all simulated",
      "Chats aren't stored on PrepPal's server. If AI mode is switched on, replies come from Google's Gemini API, which may use free-tier messages to improve its products, so don't share personal info",
    ],
    offTopicReply:
      "Unfortunately, I can only help with PrepPal plans, menu, pricing, delivery, PrepPal Hero, or your rewards.",
    geminiGemUrl: "", // optional "Open Prep in Gemini" link, shown on prep.html only if filled in
  },

  // ---------------------------------------------------------------------------
  // Storage + demo tools
  // ---------------------------------------------------------------------------
  storageKey: "preppal.v1",
  presenter: {
    shortcut: "Shift+D",
  },

  // ---------------------------------------------------------------------------
  // Team, feedback, testing log (edit Sunday)
  // ---------------------------------------------------------------------------
  team: [
    { name: "Team member 1", role: "Strategy & report" },   // TODO-BRAND
    { name: "Team member 2", role: "Design & content" },    // TODO-BRAND
    { name: "Team member 3", role: "Build & demo" },        // TODO-BRAND
  ],
  course: "Marketing final project — AI-Powered Metaverse Brand Experience",
  feedbackFormUrl: "", // Google Form link; the feedback card hides when empty
  improvementsFromTesting: [
    // { issue: "Testers couldn't find the wheel", improvement: "Added a glowing path + HUD hint", outcome: "4/4 found it on retest" },
  ],
  aiToolsUsed: [
    { tool: "Claude Code (Anthropic)", use: "Site build, copy drafts, SVG art, QA" },
    { tool: "Google Gemini API (optional)", use: "Wired in for Prep's AI replies; this deployment runs Prep's scripted engine (no API key set)" },
  ],
};

export default CONFIG;
