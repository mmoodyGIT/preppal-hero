// =============================================================================
// NFTs (SIMULATED): mint, own, equip, and redeem. Every mint and redemption is
// written to PrepPal Chain, so ownership and one-time use can be verified.
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState } from "./state.js";
import { addBlock, ensureChain, walletAddress } from "./chain.js";
import { clothingRecord, heroPassRecord, accessPassRecord, rarityInfo, displayTokenId } from "./nft-records.js";
import { itemById } from "./data/items.js";
import { track } from "./metrics.js";

export { displayTokenId };

async function mintRecord(record, blockType, data) {
  await ensureChain();
  record.owner = walletAddress();
  setState((s) => { s.nfts.push(record); }, { silent: true });
  const b = await addBlock({
    type: blockType,
    tokenId: record.tokenId,
    from: CONFIG.chain.mintFromAddress,
    to: record.owner,
    data,
  });
  setState((s) => {
    const n = s.nfts.find((x) => x.tokenId === record.tokenId);
    n.txHash = b.hash;
    n.mintedAt = b.timestamp;
  });
  return getState().nfts.find((x) => x.tokenId === record.tokenId);
}

export async function mintClothing(itemId, { source = "wheel" } = {}) {
  const rec = clothingRecord(getState().nfts, itemId, { source });
  const nft = await mintRecord(rec, "MINT_CLOTHING", {
    item: rec.name, rarity: rec.rarity, edition: rec.edition, maxSupply: rec.maxSupply, source,
  });
  track("nft_minted", { rarity: rec.rarity, item: itemId, source });
  return nft;
}

export async function mintHeroPass({ score = null, source = "quiz" } = {}) {
  const rec = heroPassRecord(getState().nfts, { source, score });
  const nft = await mintRecord(rec, "MINT_DISCOUNT", {
    item: rec.name, code: rec.code, percent: rec.percent, maxUses: rec.maxUses, expires: rec.expires, score, source,
  });
  track("discount_earned", { score, source });
  return nft;
}

/** Day-14 access pass (only ever one). */
export async function mintAccessPass() {
  if (getState().nfts.some((n) => n.kind === "access")) return null;
  const rec = accessPassRecord(getState().nfts);
  return mintRecord(rec, "ACCESS_PASS_MINT", { item: rec.name, reason: "14-day order streak complete" });
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------
export const ownedNFTs = () => getState().nfts;
export const clothingNFTs = () => getState().nfts.filter((n) => n.kind === "clothing");
export const heroPasses = () => getState().nfts.filter((n) => n.kind === "discount");
export const nftByToken = (tokenId) => getState().nfts.find((n) => n.tokenId === tokenId) || null;
export const countOwned = (itemId) => getState().nfts.filter((n) => n.itemId === itemId).length;
export const isExpired = (n) => n.expires && new Date(n.expires).getTime() < Date.now();

export function activeHeroPass() {
  return heroPasses().find((n) => n.status === "active" && !isExpired(n)) || null;
}

export const CODE_RE = /PREP-\d{2}-[A-Z0-9]{4}/i;

/**
 * Check a code against PrepPal Chain state.
 * @returns {{ok: boolean, nft?: object, reason?: "not-found"|"not-owner"|"redeemed"|"expired"}}
 */
export function validateCode(code) {
  const c = String(code || "").trim().toUpperCase();
  const nft = heroPasses().find((n) => n.code === c);
  if (!nft) return { ok: false, reason: "not-found", code: c };
  if (nft.owner !== walletAddress()) return { ok: false, reason: "not-owner", nft, code: c };
  if (nft.status === "redeemed") return { ok: false, reason: "redeemed", nft, code: c };
  if (isExpired(nft)) return { ok: false, reason: "expired", nft, code: c };
  return { ok: true, nft, code: c };
}

/** Mark a Hero Pass redeemed on-chain for an order. Returns the REDEEM block. */
export async function redeemHeroPass(code, order) {
  const v = validateCode(code);
  if (!v.ok) throw new Error(`Cannot redeem: ${v.reason}`);
  const b = await addBlock({
    type: "REDEEM",
    tokenId: v.nft.tokenId,
    from: walletAddress(),
    to: CONFIG.chain.mintFromAddress,
    data: { code: v.code, orderId: order.id, percent: v.nft.percent, discount: order.discount?.amount ?? null, total: order.total },
  });
  setState((s) => {
    const n = s.nfts.find((x) => x.tokenId === v.nft.tokenId);
    n.status = "redeemed";
    n.redeemedTx = b.hash;
    n.redeemedOrder = order.id;
    n.redeemedAt = b.timestamp;
    const o = s.orders.find((x) => x.id === order.id);
    if (o) o.txHash = b.hash;
  });
  track("code_redeemed", { code: v.code, orderId: order.id });
  return b;
}

// ---------------------------------------------------------------------------
// Equip (state only; the spec makes an EQUIP transaction optional)
// ---------------------------------------------------------------------------
export function isEquipped(tokenId) {
  return Object.values(getState().avatar.equipped).includes(tokenId);
}

export function equip(tokenId) {
  const nft = nftByToken(tokenId);
  if (!nft || nft.kind !== "clothing") return;
  setState((s) => {
    const eq = s.avatar.equipped;
    // Free every slot this item needs (and any multi-slot item sitting in them).
    for (const slot of nft.slots) {
      const occupying = eq[slot];
      if (occupying) for (const k of Object.keys(eq)) if (eq[k] === occupying) delete eq[k];
    }
    for (const slot of nft.slots) eq[slot] = tokenId;
  });
}

export function unequip(tokenId) {
  setState((s) => {
    for (const k of Object.keys(s.avatar.equipped)) if (s.avatar.equipped[k] === tokenId) delete s.avatar.equipped[k];
  });
}

/** Map of slot → itemId for rendering. */
export function equippedItems(equipped = getState().avatar.equipped) {
  const out = {};
  for (const [slot, tokenId] of Object.entries(equipped)) {
    const n = nftByToken(tokenId);
    if (n) out[slot] = n.itemId;
  }
  return out;
}

// ---------------------------------------------------------------------------
// ERC-721-style metadata (for the detail view)
// ---------------------------------------------------------------------------
export function metadataFor(nft) {
  const item = itemById(nft.itemId);
  const attrs = [{ trait_type: "Collection", value: nft.collection }];
  if (nft.kind === "clothing") {
    attrs.push({ trait_type: "Rarity", value: rarityInfo(nft.rarity)?.name });
    attrs.push({ trait_type: "Slot", value: nft.slots.join(" + ") });
    attrs.push({ display_type: "number", trait_type: "Edition", value: nft.edition, max_value: nft.maxSupply });
  }
  if (nft.kind === "discount") {
    attrs.push({ trait_type: "Discount", value: `${nft.percent}%` });
    attrs.push({ trait_type: "Status", value: nft.status });
    attrs.push({ trait_type: "Max uses", value: nft.maxUses });
    attrs.push({ display_type: "date", trait_type: "Expires", value: Math.floor(new Date(nft.expires).getTime() / 1000) });
  }
  return {
    name: `${nft.name} ${displayTokenId(nft.tokenId)}`,
    description: item?.description || nft.name,
    image: `ipfs://simulated/preppal/${nft.itemId}.svg`,
    external_url: `locker.html#${nft.tokenId}`,
    token_id: nft.tokenId,
    owner: nft.owner,
    attributes: attrs,
    ...(nft.kind === "discount" ? { type: "discount", percent: nft.percent, status: nft.status, maxUses: nft.maxUses, expires: nft.expires } : {}),
    ...(item?.perk ? { perk: item.perk } : {}),
    simulated: true,
  };
}
