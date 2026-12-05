// =============================================================================
// "PrepPal Hero Threads": the 10 wearable clothing NFTs (Prize Wheel), plus the
// Hero Pass discount NFT. Art for each is drawn in js/wardrobe.js (Phase 3).
// All original designs: no real brands, logos, or look-alikes.
// =============================================================================

export const ITEMS = [
  { id: "leafy-beanie", name: "Leafy Green Beanie", rarity: "common", slots: ["hat"],
    description: "PrepPal-green knit beanie with a little leaf patch." },
  { id: "prep-apron", name: "Meal-Prep Apron", rarity: "common", slots: ["top"],
    description: "Kitchen-ready apron with a PrepPal logo pocket." },
  { id: "fresh-kicks", name: "Fresh Kicks", rarity: "common", slots: ["shoes"],
    description: "Clean white sneakers with a fresh green stripe." },
  { id: "lunchbox-pack", name: "Lunchbox Backpack", rarity: "common", slots: ["back"],
    description: "A tiny backpack shaped like a meal-prep container." },
  { id: "avocado-hoodie", name: "Avocado Hoodie", rarity: "rare", slots: ["top"],
    description: "Cozy green hoodie with an all-over avocado print." },
  { id: "chef-toque", name: "Chef's Toque", rarity: "rare", slots: ["hat"],
    description: "A tall chef hat stamped with the PrepPal emblem." },
  { id: "sweatband-set", name: "Sweatband Set", rarity: "rare", slots: ["accessory"],
    description: "Headband and wristbands in bright citrus colors." },
  { id: "hero-tracksuit", name: "Hero Track Suit", rarity: "epic", slots: ["top", "bottoms"],
    description: "Two-tone green and cream track suit with lightning stripes." },
  { id: "citrus-jets", name: "Citrus Jet Sneakers", rarity: "epic", slots: ["shoes"],
    description: "Glowing orange high-tops with little flame trails." },
  { id: "golden-spatula-cape", name: "Golden Spatula Cape", rarity: "legendary", slots: ["back"],
    description: "A flowing gold cape with a spatula crest and an animated shimmer.",
    perk: "Real-world perk: 1 free week of PrepPal meals + a limited PrepPal tote (SIMULATED)" },
];

export const HERO_PASS = {
  id: "hero-pass",
  name: "PrepPal Hero Pass — 15% Off",
  rarity: "hero",
  description: "A one-time 15% discount on your next PrepPal order. Redeem it with Prep.",
};

export const itemById = (id) => ITEMS.find((i) => i.id === id) || (id === HERO_PASS.id ? HERO_PASS : null);
export const itemsByRarity = (rarity) => ITEMS.filter((i) => i.rarity === rarity);
