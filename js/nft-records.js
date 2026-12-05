// =============================================================================
// NFT record builders: pure (no storage), shared by the demo seed and nft.js.
// =============================================================================

import { CONFIG } from "./config.js";
import { itemById, HERO_PASS } from "./data/items.js";

export const COLLECTIONS = {
  clothing: { prefix: "PHT", name: "PrepPal Hero Threads" },
  discount: { prefix: "PASS", name: "PrepPal Hero Pass" },
  access: { prefix: "ACCESS", name: "PrepPal Hero Access Pass" },
};

export const rarityInfo = (id) => CONFIG.rarities.find((r) => r.id === id) || null;

/** Next sequential token ID in a collection, e.g. "PHT-0004". */
export function nextTokenId(nfts, kind) {
  const c = COLLECTIONS[kind];
  const n = nfts.filter((x) => x.kind === kind).length + 1;
  return `${c.prefix}-${String(n).padStart(CONFIG.chain.tokenIdPad, "0")}`;
}

/** "#0004" for display. */
export const displayTokenId = (tokenId) => `#${String(tokenId).split("-").pop()}`;

function hashStr(s) {
  let h = 2166136261;
  for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Edition number against max supply. Simulates mints by other PrepPal students
 * with a stable per-item baseline, plus this device's own mints of the item.
 */
export function editionFor(nfts, itemId, maxSupply) {
  const baseline = (hashStr(itemId) % Math.max(1, Math.floor(maxSupply * 0.35))) + 1;
  const mine = nfts.filter((x) => x.itemId === itemId).length;
  return Math.min(maxSupply, baseline + mine);
}

export function clothingRecord(nfts, itemId, { owner = null, source = "wheel" } = {}) {
  const item = itemById(itemId);
  const r = rarityInfo(item.rarity);
  return {
    tokenId: nextTokenId(nfts, "clothing"),
    kind: "clothing",
    collection: COLLECTIONS.clothing.name,
    itemId,
    name: item.name,
    rarity: item.rarity,
    slots: item.slots,
    edition: editionFor(nfts, itemId, r.maxSupply),
    maxSupply: r.maxSupply,
    owner,
    source,
    mintedAt: new Date().toISOString(),
    txHash: null,
  };
}

export function newHeroCode(nfts) {
  const { codePrefix, codeAlphabet, codeLength } = CONFIG.heroPass;
  const used = new Set(nfts.map((n) => n.code).filter(Boolean));
  let code;
  do {
    const a = new Uint32Array(codeLength);
    crypto.getRandomValues(a);
    code = codePrefix + [...a].map((v) => codeAlphabet[v % codeAlphabet.length]).join("");
  } while (used.has(code));
  return code;
}

export function heroPassRecord(nfts, { owner = null, source = "quiz", score = null } = {}) {
  const issued = new Date();
  const expires = new Date(issued.getTime() + CONFIG.heroPass.validDays * 86400000);
  return {
    tokenId: nextTokenId(nfts, "discount"),
    kind: "discount",
    collection: COLLECTIONS.discount.name,
    itemId: HERO_PASS.id,
    name: CONFIG.heroPass.name,
    rarity: "hero",
    code: newHeroCode(nfts),
    percent: CONFIG.heroPass.percent,
    status: "active",
    maxUses: CONFIG.heroPass.maxUses,
    expires: expires.toISOString(),
    edition: nfts.filter((x) => x.kind === "discount").length + 1,
    maxSupply: null,
    owner,
    source,
    score,
    mintedAt: issued.toISOString(),
    txHash: null,
    redeemedTx: null,
    redeemedOrder: null,
    redeemedAt: null,
  };
}

export function accessPassRecord(nfts, { owner = null } = {}) {
  return {
    tokenId: nextTokenId(nfts, "access"),
    kind: "access",
    collection: COLLECTIONS.access.name,
    itemId: "access-pass",
    name: "PrepPal Hero Access Pass",
    rarity: "access",
    edition: nfts.filter((x) => x.kind === "access").length + 1,
    maxSupply: null,
    owner,
    source: "streak",
    mintedAt: new Date().toISOString(),
    txHash: null,
  };
}
