// =============================================================================
// NFT collectible cards: item art (the item drawn on a faint mannequin, cropped
// to its slot), rarity frame, edition, and the PrepPal Chain badge. Plus the
// Hero Pass ticket and the Access Pass. All original SVG.
// =============================================================================

import { CONFIG } from "./config.js";
import { geometry, STAGE_PARAMS } from "./avatar.js";
import { WARDROBE, emblem } from "./wardrobe.js";
import { itemById } from "./data/items.js";
import { displayTokenId } from "./nft-records.js";

let n = 0;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CROPS = {
  hat: (g) => [g.headX - 42, g.headY - 66, 84, 84],
  top: (g) => [g.cx - 74, g.shoulderY - 34, 148, 148],
  topbottoms: () => [8, 34, 184, 222],
  shoes: (g) => [g.cx - 46, g.footY - 26, 92, 46],
  back: () => [4, 34, 192, 222],
  accessory: (g) => [g.cx - 70, g.headY - 40, 140, 150],
};

function mannequin(g) {
  const c = "#d7dbd0";
  return `<g opacity=".55">
    <path d="${g.torso}" fill="${c}"/>
    ${[g.lArm, g.rArm].map((a) => `<path d="M${a.joint.x} ${a.joint.y}L${a.elbow.x} ${a.elbow.y}L${a.hand.x} ${a.hand.y}" stroke="${c}" stroke-width="${g.armT * 2}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`).join("")}
    <rect x="${g.lLegX}" y="${g.hipY - 8}" width="${g.legW}" height="${g.footY - g.hipY + 8}" fill="${c}"/>
    <rect x="${g.rLegX}" y="${g.hipY - 8}" width="${g.legW}" height="${g.footY - g.hipY + 8}" fill="${c}"/>
    <rect x="${g.headX - 7}" y="${g.headY + 16}" width="14" height="${g.shoulderY - g.headY - 14}" fill="${c}"/>
    <circle cx="${g.headX}" cy="${g.headY}" r="${g.headR}" fill="${c}"/>
  </g>`;
}

/** Square-ish SVG of one clothing item. */
export function itemArt(itemId, { label = null } = {}) {
  const item = itemById(itemId);
  const w = WARDROBE[itemId];
  if (!item || !w) return "";
  const g = geometry(STAGE_PARAMS[3]);
  const ctx = { uid: (k) => `ia${++n}${k}` };
  const slots = item.slots;
  const crop = slots.includes("top") && slots.includes("bottoms") ? CROPS.topbottoms(g)
    : slots.includes("back") ? CROPS.back(g)
    : CROPS[slots[0]](g);
  const parts = [
    w.back?.(g, ctx), mannequin(g), w.bottoms?.(g, ctx), w.shoes?.(g, ctx), w.top?.(g, ctx), w.over?.(g, ctx),
    w.sleeves?.(g, ctx), w.wrists?.(g, ctx), w.hat?.(g, ctx), w.head?.(g, ctx), w.front?.(g, ctx),
  ].filter(Boolean).join("");
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="item-svg" viewBox="${crop.map((v) => v.toFixed(1)).join(" ")}" xmlns="http://www.w3.org/2000/svg" ${a11y}>${parts}</svg>`;
}

/** QR-style decorative grid derived from a string (decorative only). */
function qrPattern(seed, x, y, size) {
  let h = 2166136261;
  for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const cell = size / 9;
  let s = "";
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    const corner = (i < 3 && j < 3) || (i > 5 && j < 3) || (i < 3 && j > 5);
    h = Math.imul(h ^ (i * 31 + j), 16777619) >>> 0;
    if (corner ? (i % 2 === 0 || j % 2 === 0) && !(i === 1 && j === 1) && !(i === 7 && j === 1) && !(i === 1 && j === 7) : h % 3 === 0) {
      s += `<rect x="${(x + j * cell).toFixed(1)}" y="${(y + i * cell).toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}"/>`;
    }
  }
  return `<g fill="#1b3a28">${s}</g>`;
}

/** The Hero Pass ticket (deep green + gold foil). */
export function heroPassArt(nft = {}, { label = null } = {}) {
  const id = `hp${++n}`;
  const code = nft.code || "PREP-15-XXXX";
  const redeemed = nft.status === "redeemed";
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="pass-svg" viewBox="0 0 300 190" xmlns="http://www.w3.org/2000/svg" ${a11y}>
  <defs>
    <linearGradient id="${id}foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8860b"/><stop offset=".35" stop-color="#ffe08a"/><stop offset=".6" stop-color="#d9a521"/><stop offset="1" stop-color="#fff0b8"/></linearGradient>
    <linearGradient id="${id}holo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#c8f7ff" stop-opacity=".35"/><stop offset="1" stop-color="#ffd2ff" stop-opacity="0"/></linearGradient>
    <clipPath id="${id}clip"><path d="M12 4h276a8 8 0 0 1 8 8v54a14 14 0 0 0 0 28v84a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V94a14 14 0 0 0 0-28V12a8 8 0 0 1 8-8z"/></clipPath>
  </defs>
  <g clip-path="url(#${id}clip)">
    <rect width="300" height="190" fill="#1f4a31"/>
    <circle cx="250" cy="20" r="80" fill="#2a5c3e"/><circle cx="30" cy="190" r="70" fill="#183d28"/>
    <rect class="holo" x="-120" width="120" height="190" fill="url(#${id}holo)"/>
  </g>
  <path d="M12 4h276a8 8 0 0 1 8 8v54a14 14 0 0 0 0 28v84a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V94a14 14 0 0 0 0-28V12a8 8 0 0 1 8-8z" fill="none" stroke="url(#${id}foil)" stroke-width="4"/>
  <path d="M206 18v154" stroke="url(#${id}foil)" stroke-width="1.5" stroke-dasharray="4 4"/>
  ${emblem(44, 44, 20)}
  <text x="74" y="38" fill="#ffe08a" font-family="DM Sans, sans-serif" font-size="10" font-weight="700" letter-spacing="2">PREPPAL HERO PASS</text>
  <text x="74" y="56" fill="#f6f4ec" font-family="DM Sans, sans-serif" font-size="9" opacity=".8">One-time · Earned in PrepPal Hero</text>
  <text x="22" y="112" fill="url(#${id}foil)" font-family="Fraunces, Georgia, serif" font-size="46" font-weight="600">15% OFF</text>
  <text x="24" y="134" fill="#f6f4ec" font-family="DM Sans, sans-serif" font-size="11" font-weight="700" letter-spacing="1.5">YOUR NEXT ORDER</text>
  <rect x="22" y="148" width="150" height="24" rx="6" fill="rgba(246,244,236,.12)" stroke="rgba(255,224,138,.5)"/>
  <text x="97" y="164.5" text-anchor="middle" fill="#ffe08a" font-family="ui-monospace, Menlo, monospace" font-size="12" font-weight="700" letter-spacing="1">${esc(code)}</text>
  <rect x="220" y="40" width="64" height="64" rx="6" fill="#f6f4ec"/>
  ${qrPattern(code, 225, 45, 54)}
  <text x="252" y="124" text-anchor="middle" fill="#f6f4ec" font-family="DM Sans, sans-serif" font-size="8" opacity=".75">decorative</text>
  <text x="252" y="158" text-anchor="middle" fill="#ffe08a" font-family="DM Sans, sans-serif" font-size="8.5" font-weight="700" letter-spacing="1">PREPPAL CHAIN</text>
  <text x="252" y="170" text-anchor="middle" fill="#f6f4ec" font-family="DM Sans, sans-serif" font-size="8" opacity=".75">SIMULATED</text>
  ${redeemed ? `<g transform="rotate(-14 150 95)"><rect x="62" y="70" width="176" height="50" rx="6" fill="none" stroke="#e0533a" stroke-width="5"/><text x="150" y="105" text-anchor="middle" fill="#e0533a" font-family="DM Sans, sans-serif" font-size="30" font-weight="700" letter-spacing="4">REDEEMED</text></g>` : ""}
</svg>`;
}

export function accessPassArt({ label = null } = {}) {
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" ${a11y}>
    <rect width="200" height="200" rx="18" fill="#244b35"/><circle cx="160" cy="30" r="60" fill="#3c6249"/>
    <path d="M78 92V74a22 22 0 0 1 41-11" fill="none" stroke="#f6f4ec" stroke-width="9" stroke-linecap="round"/>
    <rect x="62" y="92" width="76" height="60" rx="12" fill="#f4944e"/><circle cx="100" cy="117" r="8" fill="#1b3a28"/><rect x="96.5" y="120" width="7" height="16" rx="3" fill="#1b3a28"/>
    <text x="100" y="178" text-anchor="middle" fill="#f6f4ec" font-family="DM Sans, sans-serif" font-size="12" font-weight="700" letter-spacing="1.5">14-DAY STREAK</text></svg>`;
}

/** Art for any owned NFT. */
export function nftArt(nft, opts) {
  if (nft.kind === "discount") return heroPassArt(nft, opts);
  if (nft.kind === "access") return accessPassArt(opts);
  return itemArt(nft.itemId, opts);
}

const RARITY_LABEL = { common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary", hero: "Hero Pass", access: "Access Pass" };

/**
 * Collectible card HTML.
 * @param {object} nft  owned NFT record, or { itemId, rarity, name } for a preview
 * @param {{button?: boolean, count?: number, equipped?: boolean}} opts
 */
export function nftCardHTML(nft, { button = true, count = 0, equipped = false } = {}) {
  const tag = button ? "button" : "div";
  const supply = nft.maxSupply ? ` of ${nft.maxSupply.toLocaleString()}` : "";
  const edition = nft.edition ? `#${String(nft.edition).padStart(4, "0")}${supply}` : "";
  const status = nft.kind === "discount" ? `<span class="nft-status ${nft.status}">${nft.status === "redeemed" ? "Redeemed" : "Active"}</span>` : "";
  return `<${tag} ${button ? 'type="button"' : ""} class="nft-card" data-rarity="${nft.rarity}" data-token="${esc(nft.tokenId || "")}" ${button ? `aria-label="${esc(nft.name)}, ${RARITY_LABEL[nft.rarity]}${edition ? `, edition ${edition}` : ""}. Open details"` : ""}>
    <span class="nft-art">${nftArt(nft)}</span>
    <span class="nft-meta">
      <span class="nft-rarity">${RARITY_LABEL[nft.rarity]}</span>${status}${equipped ? '<span class="nft-status equipped">Equipped</span>' : ""}
      <b class="nft-name">${esc(nft.name)}</b>
      <span class="nft-edition">${edition}${count > 1 ? ` · You own ${count}×` : ""}</span>
      <span class="nft-chain">◆ PrepPal Chain · ${displayTokenId(nft.tokenId || "0")}</span>
    </span>
  </${tag}>`;
}

export { RARITY_LABEL };
