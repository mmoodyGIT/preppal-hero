// =============================================================================
// PrepPal Chain (SIMULATED): a small but real hash-linked ledger in the browser.
// Each block's hash = SHA-256 over its contents + the previous block's hash,
// so changing any old block breaks every link after it (see tamperDemo()).
// =============================================================================

import { CONFIG } from "./config.js";
import { getState, setState } from "./state.js";

export const TX_TYPES = {
  GENESIS: "Genesis",
  ACCESS_PASS_MINT: "Access pass mint",
  MINT_CLOTHING: "Clothing mint",
  MINT_DISCOUNT: "Hero Pass mint",
  REDEEM: "Redemption",
};

// ---------------------------------------------------------------------------
// Hashing
// ---------------------------------------------------------------------------
const enc = new TextEncoder();
export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return "0x" + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function payload(b) {
  return JSON.stringify([b.index, b.timestamp, b.type, b.tokenId, b.from, b.to, b.data, b.prevHash]);
}
export const hashBlock = (b) => sha256(payload(b));

export function randomHex(bytes) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const shortHash = (h, n = 6) => (h ? `${h.slice(0, n + 2)}…${h.slice(-4)}` : "—");
export const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—");

// ---------------------------------------------------------------------------
// Writes are queued so two quick mints never share a prevHash.
// ---------------------------------------------------------------------------
let queue = Promise.resolve();
const enqueue = (fn) => (queue = queue.then(fn, fn));

async function appendBlock({ type, tokenId = null, from = null, to = null, data = {} }) {
  const chain = getState().chain;
  const prev = chain[chain.length - 1];
  const block = {
    index: chain.length,
    timestamp: new Date().toISOString(),
    type,
    tokenId,
    from,
    to,
    data,
    prevHash: prev ? prev.hash : "0x" + "0".repeat(64),
    hash: null,
  };
  block.hash = await hashBlock(block);
  setState((s) => { s.chain.push(block); }, { silent: true });
  return block;
}

/** Create the wallet + genesis block if missing, and mint blocks for seeded NFTs. */
let ready = null;
export function ensureChain() {
  if (ready) return ready;
  ready = enqueue(async () => {
    const s = getState();
    if (!s.wallet) {
      setState((st) => { st.wallet = { address: "0x" + randomHex(20), createdAt: new Date().toISOString() }; }, { silent: true });
    }
    if (!getState().chain.length) {
      await appendBlock({ type: "GENESIS", data: { message: CONFIG.chain.genesisMessage } });
    }
    // Seeded (pre-owned) NFTs get their mint blocks now.
    for (const nft of getState().nfts.filter((n) => !n.txHash)) {
      const b = await appendBlock({
        type: nft.kind === "discount" ? "MINT_DISCOUNT" : nft.kind === "access" ? "ACCESS_PASS_MINT" : "MINT_CLOTHING",
        tokenId: nft.tokenId,
        from: CONFIG.chain.mintFromAddress,
        to: getState().wallet.address,
        data: { item: nft.name, rarity: nft.rarity, edition: nft.edition, source: nft.source || "demo-seed" },
      });
      setState((st) => {
        const n = st.nfts.find((x) => x.tokenId === nft.tokenId);
        if (n) { n.txHash = b.hash; n.mintedAt = b.timestamp; n.owner = st.wallet.address; }
      }, { silent: true });
    }
    window.dispatchEvent(new CustomEvent("pp:state", { detail: getState() }));
    return getState();
  });
  return ready;
}
window.addEventListener("pp:reset", () => { ready = null; ensureChain(); });

/** Add a block (after the chain exists). Returns the block. */
export async function addBlock(spec) {
  await ensureChain();
  const b = await enqueue(() => appendBlock(spec));
  window.dispatchEvent(new CustomEvent("pp:state", { detail: getState() }));
  return b;
}

export const walletAddress = () => getState().wallet?.address || null;

// ---------------------------------------------------------------------------
// Verification + tamper demo
// ---------------------------------------------------------------------------
/** Recompute every hash and link. Returns { ok, count, badIndex, reason }. */
export async function verifyChain(blocks = getState().chain) {
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const expectedPrev = i === 0 ? "0x" + "0".repeat(64) : blocks[i - 1].hash;
    if (b.prevHash !== expectedPrev) return { ok: false, count: blocks.length, badIndex: i, reason: "broken link to previous block" };
    const h = await hashBlock(b);
    if (h !== b.hash) return { ok: false, count: blocks.length, badIndex: i, reason: "hash mismatch" };
  }
  return { ok: true, count: blocks.length, badIndex: -1 };
}

/**
 * Change one block's data in a TEMPORARY COPY, then verify the copy.
 * The real chain is never modified. Returns { target, before, after, result }.
 */
export async function tamperDemo() {
  const real = getState().chain;
  const copy = JSON.parse(JSON.stringify(real));
  if (copy.length < 2) return null;
  const i = Math.max(1, Math.floor(copy.length / 2));
  const before = JSON.stringify(copy[i].data);
  copy[i].data = { ...copy[i].data, rarity: "legendary", tampered: "someone edited this record" };
  const result = await verifyChain(copy);
  return { target: i, before, after: JSON.stringify(copy[i].data), result };
}

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------
const norm = (s) => String(s || "").trim().toLowerCase().replace(/^#/, "");

/** Search blocks by token ID ("0003", "#0003", "PHT-0003"), tx hash (prefix ok), or redemption code. */
export function searchChain(query) {
  const q = norm(query);
  if (!q) return [];
  return getState().chain.filter((b) => {
    const tid = norm(b.tokenId);
    return (
      (tid && (tid === q || tid.endsWith("-" + q) || tid.split("-").pop() === q.replace(/^0+/, "").padStart(4, "0"))) ||
      (q.startsWith("0x") && b.hash.toLowerCase().startsWith(q)) ||
      JSON.stringify(b.data).toLowerCase().includes(q)
    );
  });
}

export function blockByHash(hash) {
  return getState().chain.find((b) => b.hash === hash) || null;
}

/** Deterministic little identicon for a wallet address (5×5 mirrored grid). */
export function identicon(address, size = 40) {
  if (!address) return "";
  const hex = address.slice(2);
  const hue = parseInt(hex.slice(0, 3), 16) % 360;
  const fg = `hsl(${hue} 45% 38%)`;
  let cells = "";
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 3; x++) {
      const on = parseInt(hex[(y * 3 + x) % hex.length], 16) % 2 === 0;
      if (!on) continue;
      cells += `<rect x="${x * 8 + 4}" y="${y * 8 + 4}" width="8" height="8"/>`;
      if (x < 2) cells += `<rect x="${(4 - x) * 8 + 4}" y="${y * 8 + 4}" width="8" height="8"/>`;
    }
  }
  return `<svg viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" style="border-radius:10px;background:#eef2e8"><g fill="${fg}">${cells}</g></svg>`;
}
